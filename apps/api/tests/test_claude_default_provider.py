"""
Claude is the default text provider, and features that need other providers'
keys (images, knowledge base) report themselves as unavailable without them.
"""

import os
import sys

import pytest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from src.config import (  # noqa: E402
    get_default_llm_provider,
    is_image_generation_available,
    is_image_provider_configured,
    is_knowledge_base_available,
    reload_settings,
)

_KEYS = (
    "OPENAI_API_KEY",
    "ANTHROPIC_API_KEY",
    "GEMINI_API_KEY",
    "STABILITY_API_KEY",
    "VOYAGE_API_KEY",
    "COHERE_API_KEY",
)


@pytest.fixture
def env(monkeypatch):
    """Start every test with no provider keys, and reload settings around it."""
    for key in _KEYS:
        monkeypatch.delenv(key, raising=False)
    monkeypatch.setenv("ENABLE_KNOWLEDGE_BASE", "true")
    reload_settings()
    yield monkeypatch
    monkeypatch.undo()
    reload_settings()


def _set(monkeypatch, **values):
    for key, value in values.items():
        monkeypatch.setenv(key, value)
    reload_settings()


def test_claude_is_default_when_it_is_the_only_provider(env):
    _set(env, ANTHROPIC_API_KEY="test")
    assert get_default_llm_provider() == "anthropic"


def test_claude_comes_first_even_when_openai_is_configured(env):
    _set(env, ANTHROPIC_API_KEY="test", OPENAI_API_KEY="test")
    settings = reload_settings()
    assert settings.llm.available_providers[0] == "anthropic"
    assert get_default_llm_provider() == "anthropic"


def test_openai_only_deployment_still_defaults_to_openai(env):
    _set(env, OPENAI_API_KEY="test")
    assert get_default_llm_provider() == "openai"


def test_create_provider_from_env_without_a_type_uses_the_default(env):
    from src.text_generation.core import create_provider_from_env

    _set(env, ANTHROPIC_API_KEY="test")
    provider = create_provider_from_env()
    assert provider.type == "anthropic"


def test_images_unavailable_without_an_image_key(env):
    _set(env, ANTHROPIC_API_KEY="test")
    assert is_image_generation_available() is False
    assert is_image_provider_configured("openai") is False


def test_images_available_with_openai_key(env):
    _set(env, ANTHROPIC_API_KEY="test", OPENAI_API_KEY="test")
    assert is_image_generation_available() is True
    assert is_image_provider_configured("openai") is True
    assert is_image_provider_configured("stability") is False


def test_knowledge_base_needs_an_embeddings_key(env):
    _set(env, ANTHROPIC_API_KEY="test")
    assert is_knowledge_base_available() is False

    _set(env, VOYAGE_API_KEY="test")
    assert is_knowledge_base_available() is True


def test_knowledge_base_respects_the_enable_flag(env):
    _set(env, OPENAI_API_KEY="test", ENABLE_KNOWLEDGE_BASE="false")
    assert is_knowledge_base_available() is False
