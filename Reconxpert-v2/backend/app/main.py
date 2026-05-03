"""
FastAPI application factory.
Creates the app, configures middleware, and includes all routers.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import init_db
from .services.persistence import load_latest_session
from .routes import upload, results, insights, reference, system


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown lifecycle."""
    # Startup: initialize database and load latest session
    init_db()
    loaded = load_latest_session()
    if loaded:
        print("INFO: Loaded latest reconciliation session from database.")
    else:
        print("INFO: No previous session found in database.")
    yield
    # Shutdown: nothing to clean up


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    app = FastAPI(title="Reconciliation API", lifespan=lifespan)

    # Enable CORS for frontend integration
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Include all route modules
    app.include_router(upload.router)
    app.include_router(results.router)
    app.include_router(insights.router)
    app.include_router(reference.router)
    app.include_router(system.router)

    return app


# Module-level app instance (used by uvicorn)
app = create_app()
