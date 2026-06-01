from __future__ import annotations

from fastapi import FastAPI

from src.api.routes import create_router
from src.auth.jwt_verify import ReplayGuard
from src.services.analyzer import AnalyzerService
from src.settings import load_settings


def create_app() -> FastAPI:
    settings = load_settings()
    replay_guard = ReplayGuard(ttl_seconds=settings.jwt_replay_ttl_seconds)
    analyzer = AnalyzerService(matrix_file=settings.matrix_file)

    app = FastAPI(title="eXpress OU Bot", version="0.1.0")
    app.include_router(create_router(settings, replay_guard, analyzer))
    return app


app = create_app()

