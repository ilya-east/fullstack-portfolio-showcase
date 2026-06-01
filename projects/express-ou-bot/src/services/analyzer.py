from __future__ import annotations

from typing import Any, Mapping

from src.domain.commands import ReportCommand
from src.domain.matrix_scoring import CriterionDefinition, compute_weighted_score, load_matrix
from src.domain.report_builder import CriterionResult, ReportData


class AnalyzerService:
    def __init__(self, matrix_file: str) -> None:
        self.criteria: list[CriterionDefinition] = load_matrix(matrix_file)

    def analyze(self, command: ReportCommand, payload: Mapping[str, Any]) -> ReportData:
        # MVP placeholder: LLM integration will replace this deterministic baseline.
        results: list[CriterionResult] = []
        score_map: dict[str, int] = {}

        for criterion in self.criteria:
            score = 3
            score_map[criterion.criterion_id] = score
            results.append(
                CriterionResult(
                    criterion_id=criterion.criterion_id,
                    criterion_name=criterion.name,
                    score=score,
                    reason="MVP-заглушка: требуется анализ переписки через LLM",
                    evidence="Будет добавлено после подключения реального анализатора",
                )
            )

        total_score = compute_weighted_score(score_map, self.criteria)
        incident = command.incident
        status = "Предварительный отчет"
        summary = (
            "Отчет сформирован в режиме каркаса. "
            "Следующий шаг: подключение реального анализа сообщений чата."
        )
        recommendations = [
            "Подключить сбор сообщений по окну incident/from/to",
            "Подключить LLM-оценку по матрице с JSON-схемой ответа",
            "Включить маскирование персональных данных перед отправкой в LLM",
        ]

        return ReportData(
            incident=incident,
            status=status,
            summary=summary,
            total_score=total_score,
            criteria_results=results,
            recommendations=recommendations,
        )

