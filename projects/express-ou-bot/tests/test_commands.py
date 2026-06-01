import pytest

from src.domain.commands import CommandParseError, extract_command_text, parse_ou_report


def test_extract_command_text_from_message_body() -> None:
    payload = {"message": {"body": "/ou_report incident=INC-1"}}
    assert extract_command_text(payload) == "/ou_report incident=INC-1"


def test_parse_ou_report_command() -> None:
    cmd = parse_ou_report(
        "/ou_report incident=INC-42 from=2026-02-12T10:00:00Z to=2026-02-12T11:00:00Z target=this_chat"
    )
    assert cmd.incident == "INC-42"
    assert cmd.from_ts == "2026-02-12T10:00:00Z"
    assert cmd.to_ts == "2026-02-12T11:00:00Z"
    assert cmd.target == "this_chat"


def test_parse_ou_report_invalid_target() -> None:
    with pytest.raises(CommandParseError):
        parse_ou_report("/ou_report target=wrong")

