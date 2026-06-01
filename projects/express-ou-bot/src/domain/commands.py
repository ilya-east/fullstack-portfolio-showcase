from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Mapping


class CommandParseError(Exception):
    pass


@dataclass(frozen=True)
class ReportCommand:
    incident: str | None
    from_ts: str | None
    to_ts: str | None
    target: str


def extract_command_text(payload: Mapping[str, Any]) -> str | None:
    candidates = (
        payload.get("text"),
        payload.get("body"),
        _nested_get(payload, "message", "text"),
        _nested_get(payload, "message", "body"),
        _nested_get(payload, "incoming_message", "text"),
        _nested_get(payload, "incoming_message", "body"),
        _nested_get(payload, "command", "body"),
        _nested_get(payload, "command", "data"),
    )
    for value in candidates:
        if isinstance(value, str) and value.strip():
            return value.strip()
    return None


def parse_ou_report(command_text: str) -> ReportCommand:
    normalized = command_text.strip()
    if not normalized.startswith("/ou_report"):
        raise CommandParseError("Unsupported command. Use /ou_report.")

    parts = normalized.split()
    args = _parse_key_value_pairs(parts[1:])

    target = args.get("target", "this_chat")
    if target not in {"this_chat", "service_chat"}:
        raise CommandParseError("target must be one of: this_chat, service_chat")

    return ReportCommand(
        incident=args.get("incident"),
        from_ts=args.get("from"),
        to_ts=args.get("to"),
        target=target,
    )


def help_text() -> str:
    return (
        "Команды:\n"
        "/ou_report incident=<ID> from=<ISO8601> to=<ISO8601> target=<this_chat|service_chat>\n"
        "/help"
    )


def _parse_key_value_pairs(parts: list[str]) -> dict[str, str]:
    parsed: dict[str, str] = {}
    for item in parts:
        if "=" not in item:
            continue
        key, value = item.split("=", 1)
        key = key.strip()
        value = value.strip()
        if key and value:
            parsed[key] = value
    return parsed


def _nested_get(payload: Mapping[str, Any], key: str, sub_key: str) -> Any:
    value = payload.get(key)
    if not isinstance(value, Mapping):
        return None
    return value.get(sub_key)

