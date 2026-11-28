"""
Authentication routes for user registration and login.
"""
from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy.orm import Session
from typing import Optional

from agrimind.database.connection import get_db
from agrimind.models.models import User
from agrimind.schemas.schemas import UserCreate, LoginRequest, Token, UserResponse
from agrimind.core.security import (
    verify_password, get_password_hash, create_access_token
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


# ==================== Auth Dependencies ====================

def _get_authorization_header(authorization: Optional[str] = Header(default=None)) -> str:
    """Get the Authorization header."""
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
        )
    return authorization


def _get_token(authorization: str = Depends(_get_authorization_header)) -> str:
    """Extract token from Authorization header."""
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
        )
    return token


def _get_user_from_token(
    db: Session = Depends(get_db),
    token: str = Depends(_get_token)
) -> User:
    """Dependency to get the current user from a JWT token."""
    from agrimind.core.security import decode_access_token

    payload = decode_access_token(token)
    if payload is None or "sub" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )

    user = db.query(User).filter(User.id == payload["sub"]).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    return user


# ==================== Routes ====================

@router.post("/register", response_model=UserResponse)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    """Register a new user account."""
    # Check if user exists
    existing = db.query(User).filter(
        (User.email == user_data.email) | (User.username == user_data.username)
    ).first()

    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email or username already registered"
        )

    # Create new user
    user = User(
        email=user_data.email,
        username=user_data.username,
        hashed_password=get_password_hash(user_data.password),
        full_name=user_data.full_name,
        role=user_data.role,
        location=user_data.location,
        phone=user_data.phone,
        farm_size_hectares=user_data.farm_size_hectares,
        preferred_language=user_data.preferred_language,
    )

    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=Token)
def login(login_data: LoginRequest, db: Session = Depends(get_db)):
    """Login and receive a JWT token."""
    username = login_data.username
    password = login_data.password
    user = db.query(User).filter(
        (User.email == username) | (User.username == username)
    ).first()

    if not user or not verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email/username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated"
        )

    access_token = create_access_token(data={"sub": user.id, "role": user.role})
    return Token(access_token=access_token)


@router.get("/me", response_model=UserResponse)
def get_current_user(
    db: Session = Depends(get_db),
    current_user: User = Depends(_get_user_from_token)
):
    """Get the current authenticated user's profile."""
    return current_user
