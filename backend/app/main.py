from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.routers import analytics, applications, auth, candidates, career_prep, interviews, jobs
from app.seed import seed_database


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # On PostgreSQL / production, Alembic migrations are the source of truth.
    # For local SQLite quick-start, ensure tables exist if running on an empty dev DB.
    if settings.DATABASE_URL.startswith("sqlite"):
        Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    except Exception:
        db.rollback()
        if not settings.DATABASE_URL.startswith("sqlite"):
            raise
    finally:
        db.close()
    yield


app = FastAPI(
    title="HireSense AI API",
    version="1.0.0",
    description="Explainable hiring & private Career Prep REST API. Advisory AI only; human recruiters make every decision.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(HTTPException)
async def http_exception_handler(_request: Request, exc: HTTPException):
    if isinstance(exc.detail, dict) and "message" in exc.detail:
        return JSONResponse(status_code=exc.status_code, content=exc.detail)
    return JSONResponse(
        status_code=exc.status_code,
        content={"code": "HTTP_ERROR", "message": str(exc.detail), "status": exc.status_code},
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request: Request, exc: RequestValidationError):
    first = exc.errors()[0] if exc.errors() else {}
    msg = first.get("msg", "Invalid request payload.")
    return JSONResponse(
        status_code=422,
        content={"code": "VALIDATION_ERROR", "message": msg, "status": 422},
    )


@app.get("/health", tags=["Health"])
def health():
    return {"status": "ok", "aiProvider": settings.AI_PROVIDER}


app.include_router(auth.router, prefix="/api/v1")
app.include_router(jobs.router, prefix="/api/v1")
app.include_router(candidates.router, prefix="/api/v1")
app.include_router(applications.router, prefix="/api/v1")
app.include_router(interviews.router, prefix="/api/v1")
app.include_router(analytics.router, prefix="/api/v1")
app.include_router(career_prep.router, prefix="/api/v1")
