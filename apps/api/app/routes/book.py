"""
Book generation endpoints.

Authorization:
- Book generation requires content.create permission in the organization
- Pass the organization ID via X-Organization-ID header for org-scoped access
"""

import asyncio
import logging
from datetime import datetime
from functools import partial

from fastapi import APIRouter, Depends, HTTPException, status

from src.book.make_book import (
    BookGenerationError,
    generate_book,
    generate_book_with_research,
    post_process_book,
)
from src.brand.storage import get_brand_voice_storage
from src.config import get_default_llm_provider, get_settings
from src.organizations import AuthorizationContext
from src.text_generation.core import (
    GenerationOptions,
    RateLimitError,
    TextGenerationError,
    create_provider_from_env,
)

from ..auth import verify_api_key
from ..dependencies import require_content_creation
from ..error_handlers import sanitize_error_message
from ..middleware import (
    check_generation_rate_limit,
    increment_usage_for_operation,
    require_pro_tier,
    require_quota,
)
from ..models import BookGenerationRequest
from ..storage import conversations
from ..websocket import manager

logger = logging.getLogger(__name__)

router = APIRouter(tags=["book"])


@router.post(
    "/generate-book",
    status_code=status.HTTP_201_CREATED,
    summary="Generate a complete book",
    description="""
Generate an AI-powered book with multiple chapters and sections.

The generated book includes:
- Customizable number of chapters (1-20)
- Configurable sections per chapter (1-10)
- Structured topics within each chapter
- Optional web research integration
- Proofreading and humanization passes

**Quota Usage**: Book generations count as multiple generations based on chapter count.
Each chapter counts toward your monthly limit.

**Authorization:** Requires content.create permission in the organization.
Pass the organization ID via X-Organization-ID header.
    """,
    responses={
        201: {
            "description": "Book generated successfully",
            "content": {
                "application/json": {
                    "example": {
                        "success": True,
                        "type": "book",
                        "content": {
                            "title": "Complete Guide to Machine Learning",
                            "description": "A comprehensive exploration...",
                            "date": "2024-01-24",
                            "tags": ["Machine Learning", "AI"],
                            "chapters": [
                                {
                                    "number": 1,
                                    "title": "Introduction to ML",
                                    "topics": [
                                        {
                                            "title": "What is ML?",
                                            "content": "..."
                                        }
                                    ]
                                }
                            ]
                        }
                    }
                }
            }
        },
        400: {"description": "Invalid request parameters"},
        401: {"description": "Missing or invalid API key"},
        403: {"description": "Insufficient permissions"},
        429: {"description": "Rate limit or quota exceeded"},
        502: {"description": "AI provider error"},
    }
)
async def generate_book_endpoint(
    request: BookGenerationRequest,
    auth_ctx: AuthorizationContext = Depends(require_content_creation),
):
    """
    Generate a book.

    Args:
        request: The book generation request parameters.
        auth_ctx: The authorization context with user and org info.

    Returns:
        The generated book content.
    """
    # Use organization_id for scoping if available, fallback to user_id
    scope_id = auth_ctx.organization_id or auth_ctx.user_id
    user_id = auth_ctx.user_id

    logger.info(
        f"Book generation requested by user: {user_id[:8]}... "
        f"in org {auth_ctx.organization_id}, "
        f"title_length: {len(request.title)}, chapters: {request.num_chapters}"
    )
    try:
        # Enforce per-user generation rate limit BEFORE any expensive work.
        # This prevents a single user from overwhelming the LLM backend.
        await check_generation_rate_limit(user_id)

        # Pro tier features: research mode and brand voice require an upgraded plan.
        # Check tier BEFORE quota so we never decrement quota for gated features.
        if request.research or request.brand_profile_id:
            await require_pro_tier(user_id)

        # Enforce quota before doing any expensive generation work.
        # We call the dependency directly so we reuse the already-authenticated user_id.
        await require_quota(user_id)

        # Refuse someone else's conversation before spending on generation.
        if not await conversations.verify_ownership(request.conversation_id, user_id):
            raise PermissionError("Not authorized for this conversation")

        settings = get_settings()
        provider_type = request.provider_type or get_default_llm_provider()
        if provider_type not in settings.llm.available_providers:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Provider not configured: {provider_type}",
            )
        # Create generation options
        options = GenerationOptions(
            temperature=0.7,
            max_tokens=4000,
            top_p=0.9,
            frequency_penalty=0.0,
            presence_penalty=0.0,
        )

        brand_voice = None
        if request.brand_profile_id:
            try:
                storage = get_brand_voice_storage()
                fingerprint = await storage.get_fingerprint(user_id, request.brand_profile_id)
                if fingerprint and fingerprint.voice_summary:
                    brand_voice = fingerprint.voice_summary
            except Exception as e:
                logger.debug("Failed to load brand voice fingerprint: %s", e)

        # Generate book (run sync functions in thread pool to avoid blocking)
        if request.research:
            book = await asyncio.to_thread(
                partial(
                    generate_book_with_research,
                    title=request.title,
                    num_chapters=request.num_chapters,
                    sections_per_chapter=request.sections_per_chapter,
                    keywords=request.keywords,
                    tone=request.tone,
                    brand_voice=brand_voice,
                    provider_type=provider_type,
                    options=options,
                )
            )
        else:
            book = await asyncio.to_thread(
                partial(
                    generate_book,
                    title=request.title,
                    num_chapters=request.num_chapters,
                    sections_per_chapter=request.sections_per_chapter,
                    keywords=request.keywords,
                    tone=request.tone,
                    brand_voice=brand_voice,
                    provider_type=provider_type,
                    options=options,
                )
            )

        # Post-process book (run sync functions in thread pool)
        if request.proofread or request.humanize:
            provider = await asyncio.to_thread(create_provider_from_env, provider_type)
            book = await asyncio.to_thread(
                partial(
                    post_process_book,
                    book=book,
                    proofread=request.proofread,
                    humanize=request.humanize,
                    provider=provider,
                    options=options,
                )
            )

        # Attempt image generation for book cover (always-on, graceful degradation)
        try:
            from src.images.image_generator import ImageGenerator
            generator = ImageGenerator()
            full_content = "\n\n".join(
                topic.content or ""
                for chapter in book.chapters
                for topic in chapter.topics
            )
            images_result = await generator.generate_blog_images(
                content=full_content[:5000],
                title=book.title,
                keywords=book.tags,
                generate_featured=True,
                generate_social=False,
                inline_count=0,
            )
            if images_result.featured_image:
                book.image = images_result.featured_image.url
        except Exception as e:
            logger.warning(f"Book image generation failed, using default: {e}")

        # Convert book to JSON-serializable format
        book_data = {
            "title": book.title,
            "description": getattr(book, "description", None),
            "date": getattr(book, "date", None),
            "image": getattr(book, "image", None),
            "tags": book.tags,
            "chapters": [],
        }

        sources = []
        for s in getattr(book, "sources", []) or []:
            try:
                sources.append(
                    {
                        "id": int(getattr(s, "id", 0) or 0),
                        "title": str(getattr(s, "title", "") or ""),
                        "url": str(getattr(s, "url", "") or ""),
                        "snippet": str(getattr(s, "snippet", "") or ""),
                        "provider": str(getattr(s, "provider", "") or ""),
                    }
                )
            except Exception:
                continue
        if sources:
            book_data["sources"] = sources

        for chapter in book.chapters:
            chapter_data = {
                "number": chapter.number,
                "title": chapter.title,
                "topics": [],
            }

            for topic in chapter.topics:
                topic_data = {"title": topic.title, "content": topic.content}
                chapter_data["topics"].append(topic_data)

            book_data["chapters"].append(chapter_data)

        # Add user message to conversation (with persistence and ownership)
        user_message = {
            "role": "user",
            "content": "Generate a book",  # Sanitized - don't log actual title
            "timestamp": datetime.now().isoformat(),
        }
        await conversations.append(request.conversation_id, user_message, user_id=user_id)

        # Add assistant message to conversation (with persistence)
        assistant_message = {
            "role": "assistant",
            "content": f"Generated book with {len(book.chapters)} chapters",  # Sanitized
            "timestamp": datetime.now().isoformat(),
        }
        await conversations.append(request.conversation_id, assistant_message, user_id=user_id)

        # Send messages via WebSocket
        await manager.send_message(
            {"type": "message", **user_message}, request.conversation_id
        )
        await manager.send_message(
            {"type": "message", **assistant_message}, request.conversation_id
        )

        # Increment usage quota after successful generation
        # Books count as multiple generations based on chapter count
        generation_count = max(1, request.num_chapters)
        estimated_tokens = 4000 * generation_count
        await increment_usage_for_operation(
            user_id=user_id,
            operation_type="book",
            tokens_used=estimated_tokens,
            metadata={
                "title": request.title[:50],
                "chapters": request.num_chapters,
                "research": request.research,
                "provider_type": provider_type,
            },
        )

        logger.info(f"Book generated successfully: {book.title}")
        return {"success": True, "type": "book", "content": book_data}
    except ValueError as e:
        logger.warning(f"Validation error in book generation: {str(e)}")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=sanitize_error_message(str(e)))
    except RateLimitError as e:
        logger.warning(f"Rate limit exceeded in book generation: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Rate limit exceeded. Please wait {e.wait_time:.0f}s before retrying.",
        )
    except TextGenerationError as e:
        logger.error(f"Text generation error in book: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to generate content from AI provider. Please try again.",
        )
    except BookGenerationError as e:
        logger.error(f"Book generation error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate book. Please try again later.",
        )
    except PermissionError:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this conversation",
        )
    except HTTPException:
        # Preserve explicit HTTP errors (e.g., quota/auth failures).
        raise
    except (AttributeError, KeyError, TypeError) as e:
        logger.error(f"Unexpected error generating book: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred. Please try again later.",
        )
    except Exception as e:
        # Defensive catch-all: BaseHTTPMiddleware can surface exceptions as
        # ExceptionGroups; normalize to a 500 response for clients/tests.
        logger.error(f"Unhandled error generating book: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred. Please try again later.",
        )
