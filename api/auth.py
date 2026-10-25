import hashlib
import secrets
from sqlalchemy.orm import Session
from datetime import datetime

from api.models import User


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
