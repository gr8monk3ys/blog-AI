"""
Clerk JWT verification helpers.

The frontend (Next.js) authenticates users with Clerk and sends the session
token as `Authorization: Bearer <jwt>`. The backend verifies the token using
Clerk JWKS.

Configuration:
- CLERK_JWKS_URL (required): JWKS URL for your Clerk instance.
  Example: https://<your-frontend-api>.clerk.accounts.dev/.well-known/jwks.json
- CLERK_JWT_ISSUER (required): expected `iss` claim. Without it, bearer auth is off.
- CLERK_JWT_AUDIENCE (optional): expected `aud` claim (many Clerk tokens omit aud).
- CLERK_AUTHORIZED_PARTIES (optional): comma-separated frontend origins; when set,
  the token's `azp` claim must be one of them.
"""

from __future__ import annotations

import os
import time
from typing import Any, Dict, Optional

import jwt
from jwt import PyJWKClient


def get_clerk_jwks_url() -> str:
    jwks_url = os.environ.get("CLERK_JWKS_URL", "").strip()
    if not jwks_url:
        raise ValueError("CLERK_JWKS_URL is not configured (required for Clerk JWT auth)")
    return jwks_url.rstrip("/")


def get_clerk_jwt_issuer() -> Optional[str]:
    issuer = os.environ.get("CLERK_JWT_ISSUER", "").strip()
    return issuer.rstrip("/") if issuer else None


def get_clerk_jwt_audience() -> Optional[str]:
    raw = os.environ.get("CLERK_JWT_AUDIENCE", "").strip()
    if not raw or raw.lower() in ("none", "null", "disabled"):
        return None
    return raw


def get_clerk_authorized_parties() -> frozenset[str]:
    raw = os.environ.get("CLERK_AUTHORIZED_PARTIES", "")
    return frozenset(p.strip().rstrip("/") for p in raw.split(",") if p.strip())


def is_clerk_jwt_configured() -> bool:
    return bool(os.environ.get("CLERK_JWKS_URL", "").strip() and get_clerk_jwt_issuer())


_jwks_cache: dict[str, tuple[PyJWKClient, float]] = {}
_JWKS_CACHE_TTL = 3600  # 1 hour


def _get_jwks_client(jwks_url: str) -> PyJWKClient:
    now = time.time()
    if jwks_url in _jwks_cache:
        client, cached_at = _jwks_cache[jwks_url]
        if now - cached_at < _JWKS_CACHE_TTL:
            return client
    client = PyJWKClient(jwks_url)
    _jwks_cache[jwks_url] = (client, now)
    # Evict expired entries
    expired = [k for k, (_, t) in _jwks_cache.items() if now - t >= _JWKS_CACHE_TTL]
    for k in expired:
        del _jwks_cache[k]
    return client


def verify_clerk_session_token(token: str) -> Dict[str, Any]:
    """
    Verify a Clerk session token (JWT) and return decoded claims.

    Raises jwt.PyJWTError subclasses on invalid tokens.
    """
    jwks_url = get_clerk_jwks_url()
    issuer = get_clerk_jwt_issuer()
    if issuer is None:
        raise ValueError("CLERK_JWT_ISSUER is not configured (required for Clerk JWT auth)")
    audience = get_clerk_jwt_audience()

    jwks_client = _get_jwks_client(jwks_url)
    signing_key = jwks_client.get_signing_key_from_jwt(token)

    options: dict[str, Any] = {
        "require": ["exp", "iat", "sub", "iss"],
        "verify_iss": True,
        "verify_aud": audience is not None,
    }
    kwargs: dict[str, Any] = {"options": options, "issuer": issuer}
    if audience is not None:
        kwargs["audience"] = audience

    claims = jwt.decode(
        token,
        signing_key.key,
        algorithms=["RS256"],
        **kwargs,
    )

    parties = get_clerk_authorized_parties()
    if parties and str(claims.get("azp", "")).rstrip("/") not in parties:
        raise jwt.InvalidTokenError("azp is not an authorized party")
    return claims

