import time

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.exc import DBAPIError, IntegrityError, InterfaceError, OperationalError
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.core.security import create_access_token, get_initials, hash_password, verify_password
from app.database import get_db
from app.models import CandidateProfile, RecruiterProfile, User
from app.schemas import LoginRequest, RegisterRequest
from app.serializers import serialize_user

router = APIRouter(prefix="/auth", tags=["Auth"])

_DB_RETRY_DELAYS = (0.5, 1.0, 2.0, 4.0)


def _fetch_user_with_reconnect(db: Session, email: str) -> User | None:
    """
    Safely retry the login user lookup when a serverless/managed database is
    waking from sleep (transient OperationalError, InterfaceError, or
    invalidated connection). Never logs credentials.
    """
    last_error: Exception | None = None
    for attempt in range(len(_DB_RETRY_DELAYS) + 1):
        try:
            return db.scalar(select(User).where(User.email == email))
        except (OperationalError, InterfaceError, DBAPIError) as exc:
            is_transient = isinstance(exc, (OperationalError, InterfaceError)) or bool(
                getattr(exc, "connection_invalidated", False)
            )
            if not is_transient:
                raise
            last_error = exc
            db.rollback()
            try:
                bind = db.get_bind()
                # Dispose stale pool connections so the next attempt opens a fresh one
                if bind is not None and not str(bind.url).startswith("sqlite:///:memory:"):
                    bind.dispose()
            except Exception:
                pass
            if attempt < len(_DB_RETRY_DELAYS):
                time.sleep(_DB_RETRY_DELAYS[attempt])

    raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail={
            "code": "DATABASE_WAKING",
            "message": "The database is still starting up. Please try again in a moment.",
            "status": 503,
        },
    ) from last_error


def _build_session(user: User) -> dict:
    token, expires_at = create_access_token(user.id, user.role, user.email)
    return {
        "token": token,
        "user": serialize_user(user),
        "expiresAt": expires_at.isoformat(),
    }


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return _build_session(current_user)


@router.post("/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = _fetch_user_with_reconnect(db, email)
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "INVALID_CREDENTIALS",
                "message": "Invalid email or password.",
                "status": 401,
            },
        )
    return _build_session(user)


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    existing = _fetch_user_with_reconnect(db, email)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "code": "EMAIL_EXISTS",
                "message": "An account with this email already exists. Please sign in instead.",
                "status": 409,
            },
        )

    if payload.role == "recruiter" and not (payload.company and len(payload.company.strip()) >= 2):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "COMPANY_REQUIRED",
                "message": "Company name is required for recruiter accounts.",
                "status": 400,
            },
        )

    user = User(
        email=email,
        password_hash=hash_password(payload.password),
        name=payload.name.strip(),
        role=payload.role,
        title=(payload.title or "").strip() or ("Recruiter" if payload.role == "recruiter" else "Job Seeker"),
        company=payload.company.strip() if payload.role == "recruiter" and payload.company else None,
        avatar_initials=get_initials(payload.name),
    )
    db.add(user)
    db.flush()

    if user.role == "candidate":
        db.add(
            CandidateProfile(
                user_id=user.id,
                location="Remote",
                headline=user.title,
                summary="",
                years_experience=0,
                skills=[],
                preferred_work_mode="remote",
                experience=[],
                education=[],
            )
        )
    elif user.role == "recruiter":
        db.add(
            RecruiterProfile(
                user_id=user.id,
                company_name=user.company or "",
                title=user.title,
                phone="",
            )
        )

    try:
        db.commit()
        db.refresh(user)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "code": "EMAIL_EXISTS",
                "message": "An account with this email already exists. Please sign in instead.",
                "status": 409,
            },
        ) from exc
    except Exception:
        db.rollback()
        raise
    return _build_session(user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(_current_user: User = Depends(get_current_user)):
    return Response(status_code=status.HTTP_204_NO_CONTENT)
