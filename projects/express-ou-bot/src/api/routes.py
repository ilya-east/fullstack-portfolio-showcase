from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Header, HTTPException

from src.auth.jwt_verify import AuthError, ReplayGuard, verify_botx_jwt
from src.domain.commands import CommandParseError, extract_command_text, help_text, parse_ou_report
from src.domain.report_builder import build_report_text
from src.services.analyzer import AnalyzerService
from src.settings import Settings


def create_router(
    settings: Settings,
    replay_guard: ReplayGuard,
    analyzer: AnalyzerService,
) -> APIRouter:
    router = APIRouter()

    @router.get("/status")
    def status() -> dict[str, Any]:
        return {
            "status": "ok",
            "service": "express-ou-bot",
            "commands": ["/ou_report", "/help"],
            "version": "0.1.0",
        }

    @router.post("/notification/callback")
    def notification_callback(payload: dict[str, Any]) -> dict[str, Any]:
        return {"status": "accepted", "payload_keys": sorted(payload.keys())}

    @router.post("/command")
    def command(
        payload: dict[str, Any],
        authorization: str | None = Header(default=None),
    ) -> dict[str, Any]:
        try:
            token = verify_botx_jwt(authorization, settings, replay_guard)
        except AuthError as exc:
            raise HTTPException(status_code=401, detail=str(exc)) from exc

        command_text = extract_command_text(payload)
        if not command_text:
            return {
                "status": "ignored",
                "message": "Command text not found in payload",
                "bot_id": token.bot_id,
            }

        if command_text.startswith("/help"):
            return {"status": "ok", "reply": help_text(), "bot_id": token.bot_id}

        if command_text.startswith("/ou_report"):
            try:
                report_command = parse_ou_report(command_text)
            except CommandParseError as exc:
                raise HTTPException(status_code=400, detail=str(exc)) from exc

            report = analyzer.analyze(report_command, payload)
            text = build_report_text(report)
            return {
                "status": "ok",
                "bot_id": token.bot_id,
                "target": report_command.target,
                "reply": text,
            }

        return {
            "status": "ignored",
            "bot_id": token.bot_id,
            "reply": "Неизвестная команда. Используйте /help",
        }

    return router

