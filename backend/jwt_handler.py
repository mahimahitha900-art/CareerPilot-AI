"""
jwt_handler.py

Functions for creating and verifying JWT access tokens.
"""

import os
from datetime import datetime, timedelta, timezone
from pathlib import Path

from dotenv import load_dotenv
from jose import JWTError, jwt

BACKEND_DIR = Path(__file__).resolve().parent
load_dotenv(BACKEND_DIR / ".env", override=False)

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "120"))


def _get_secret_key() -> str:
    secret_key = os.getenv("JWT_SECRET_KEY", "").strip()
    if not secret_key:
        raise RuntimeError(
            "JWT_SECRET_KEY is not configured. Please set JWT_SECRET_KEY in backend/.env "
            "or your environment variables."
        )
    return secret_key


def create_access_token(data: dict) -> str:
    """Create a signed JWT access token with an expiration timestamp."""
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )
    to_encode.update({"exp": expire})
    return jwt.encode(
        to_encode,
        _get_secret_key(),
        algorithm=ALGORITHM,
    )


def verify_token(token: str) -> dict | None:
    """Verify a JWT token and return its payload, or None if invalid/expired."""
    try:
        return jwt.decode(
            token,
            _get_secret_key(),
            algorithms=[ALGORITHM],
        )
    except JWTError:
        return None
