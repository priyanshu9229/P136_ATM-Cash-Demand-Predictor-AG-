import os
import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, Any
import jwt
from sqlalchemy.orm import Session

from api.models import User

# JWT Cryptographic Configuration
SECRET_KEY = os.getenv("JWT_SECRET_KEY", "p136-atm-treasury-jwt-secret-key-2026")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 8  # 8 hours operational banking shift


def hash_password(password: str) -> str:
    """
    Hash a plain-text password using standard PBKDF2-HMAC-SHA256 with 100,000 iterations.
    Generates a secure 16-byte cryptographic salt.
    """
    salt = secrets.token_hex(16)
    key = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100000)
    return f"pbkdf2_sha256:100000:{salt}:{key.hex()}"


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verify a plain-text password against a stored PBKDF2 hash using constant-time comparison
    to prevent timing attacks.
    """
    try:
        parts = hashed_password.split(":")
        if len(parts) != 4 or parts[0] != "pbkdf2_sha256":
            return False

        iterations = int(parts[1])
        salt = parts[2]
        expected_key = parts[3]

        computed_key = hashlib.pbkdf2_hmac(
            "sha256",
            plain_password.encode("utf-8"),
            salt.encode("utf-8"),
            iterations
        )
        return secrets.compare_digest(computed_key.hex(), expected_key)
    except Exception:
        return False


def create_access_token(data: Dict[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    """
    Generate a cryptographically signed JSON Web Token (JWT) encoding user identity, role, and expiry.
    """
    to_encode = data.copy()
    now = datetime.now(timezone.utc)
    if expires_delta:
        expire = now + expires_delta
    else:
        expire = now + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)

    to_encode.update({
        "exp": expire,
        "iat": now
    })
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def decode_access_token(token: str) -> Dict[str, Any]:
    """
    Decode and validate a JWT access token signature and expiration timestamp.
    Raises jwt.PyJWTError if invalid or expired.
    """
    payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    return payload


def seed_demo_users(db: Session) -> None:
    """
    Idempotent database seeder that creates default role-based bank accounts
    if the users table is currently empty.
    """
    existing_count = db.query(User).count()
    if existing_count > 0:
        return

    demo_accounts = [
        {
            "username": "treasury",
            "password": "Treasury@123",
            "full_name": "Priya Singh",
            "role": "treasury_officer"
        },
        {
            "username": "auditor",
            "password": "Auditor@123",
            "full_name": "Amit Sharma",
            "role": "auditor"
        },
        {
            "username": "admin",
            "password": "Admin@123",
            "full_name": "System Administrator",
            "role": "admin"
        }
    ]

    for acc in demo_accounts:
        user = User(
            username=acc["username"],
            hashed_password=hash_password(acc["password"]),
            full_name=acc["full_name"],
            role=acc["role"],
            is_active=1,
            created_at=datetime.utcnow()
        )
        db.add(user)

    db.commit()
