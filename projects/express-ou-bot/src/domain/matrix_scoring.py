from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import yaml


VALID_SCORES = {1, 3, 5}


class MatrixError(Exception):
    pass


@dataclass(frozen=True)
class CriterionDefinition:
    criterion_id: str
    name: str
    weight: float


def load_matrix(path: str) -> list[CriterionDefinition]:
    raw = yaml.safe_load(Path(path).read_text(encoding="utf-8"))
    if not isinstance(raw, dict) or not isinstance(raw.get("criteria"), list):
        raise MatrixError("Matrix file must contain 'criteria' array")

    result: list[CriterionDefinition] = []
    for index, item in enumerate(raw["criteria"], start=1):
        if not isinstance(item, dict):
            raise MatrixError(f"Criterion #{index} must be an object")
        criterion_id = str(item.get("id", "")).strip()
        name = str(item.get("name", "")).strip()
        weight = float(item.get("weight", 0))
        if not criterion_id or not name or weight <= 0:
            raise MatrixError(f"Criterion #{index} has invalid id/name/weight")
        result.append(
            CriterionDefinition(
                criterion_id=criterion_id,
                name=name,
                weight=weight,
            )
        )
    return result


def compute_weighted_score(
    scores: dict[str, int], criteria: list[CriterionDefinition]
) -> float:
    if not criteria:
        raise MatrixError("Criteria list is empty")

    total_weight = sum(c.weight for c in criteria)
    if total_weight <= 0:
        raise MatrixError("Total matrix weight must be positive")

    weighted_sum = 0.0
    for criterion in criteria:
        if criterion.criterion_id not in scores:
            raise MatrixError(f"Missing score for criterion '{criterion.criterion_id}'")
        score = scores[criterion.criterion_id]
        if score not in VALID_SCORES:
            raise MatrixError(
                f"Invalid score {score} for criterion '{criterion.criterion_id}'"
            )
        weighted_sum += score * criterion.weight

    percentage = (weighted_sum / (5.0 * total_weight)) * 100.0
    return round(percentage, 2)

