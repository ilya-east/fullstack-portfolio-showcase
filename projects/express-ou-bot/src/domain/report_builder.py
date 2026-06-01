from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class CriterionResult:
    criterion_id: str
    criterion_name: str
    score: int
    reason: str
    evidence: str


@dataclass(frozen=True)
class ReportData:
    incident: str | None
    status: str
    summary: str
    total_score: float
    criteria_results: list[CriterionResult]
    recommendations: list[str]


def build_report_text(report: ReportData) -> str:
    incident = report.incident or "не указан"
    lines: list[str] = [
        f"Отчет по инциденту: {incident}",
        f"Статус: {report.status}",
        f"Итоговый балл: {report.total_score}%",
        "",
        "Краткое описание:",
        report.summary,
        "",
        "Оценка по критериям:",
    ]

    for item in report.criteria_results:
        lines.append(
            f"- {item.criterion_name}: {item.score}/5. "
            f"Обоснование: {item.reason}. Пример: {item.evidence}"
        )

    lines.append("")
    lines.append("Рекомендации:")
    for rec in report.recommendations:
        lines.append(f"- {rec}")

    return "\n".join(lines)

