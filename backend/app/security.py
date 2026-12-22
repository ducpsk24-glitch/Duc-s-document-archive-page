"""Security helpers for password hashing and constant-time token verification."""

from __future__ import annotations

import hashlib
import hmac
import secrets


def hash_password(password: str) -> str:
    """Hash a file unlock password using salted SHA-256.

    Format: ``sha256$<random-hex-salt>$<hex-digest>``
    """
    salt = secrets.token_hex(16)
    digest = hashlib.sha256(f"{salt}:{password}".encode("utf-8")).hexdigest()
    return f"sha256${salt}${digest}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify a plaintext password against a stored hash in constant time.

    Supports:
    - Salted SHA-256: ``sha256$<salt>$<hex-digest>``
    - PBKDF2-SHA256: ``pbkdf2_sha256$<iterations>$<salt>$<hex-digest>``
    - Legacy unsalted SHA-256 hex digest (64 hex characters)
    """
    if not stored_hash:
        return False

    normalized = stored_hash.strip()

    if normalized.startswith("sha256$"):
        parts = normalized.split("$")
        if len(parts) != 3:
            return False
        _, salt, expected_digest = parts
        actual_digest = hashlib.sha256(f"{salt}:{password}".encode("utf-8")).hexdigest()
        return hmac.compare_digest(actual_digest.lower(), expected_digest.lower())

    if normalized.startswith("pbkdf2_sha256$"):
        parts = normalized.split("$")
        if len(parts) != 4:
            return False
        _, iterations_raw, salt, expected_digest = parts
        try:
            iterations = int(iterations_raw)
        except ValueError:
            return False
        if iterations <= 0:
            return False
        actual_digest = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt.encode("utf-8"),
            iterations,
        ).hex()
        return hmac.compare_digest(actual_digest.lower(), expected_digest.lower())

    if len(normalized) == 64:
        try:
            bytes.fromhex(normalized)
        except ValueError:
            return False
        actual_digest = hashlib.sha256(password.encode("utf-8")).hexdigest()
        return hmac.compare_digest(actual_digest.lower(), normalized.lower())

    return False


def verify_admin_token(provided_token: str, expected_token: str) -> bool:
    """Compare the provided admin token with the configured secret in constant time."""
    if not expected_token or not provided_token:
        return False
    return hmac.compare_digest(
        provided_token.strip().encode("utf-8"),
        expected_token.strip().encode("utf-8"),
    )
