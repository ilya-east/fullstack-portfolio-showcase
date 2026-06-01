from pathlib import Path

import pytest

from src.domain.matrix_scoring import MatrixError, compute_weighted_score, load_matrix


MATRIX_PATH = Path(__file__).resolve().parents[1] / "src" / "config" / "matrix.v1.yaml"


def test_all_scores_three_is_sixty_percent() -> None:
    criteria = load_matrix(str(MATRIX_PATH))
    scores = {item.criterion_id: 3 for item in criteria}
    assert compute_weighted_score(scores, criteria) == 60.0


def test_missing_score_raises_error() -> None:
    criteria = load_matrix(str(MATRIX_PATH))
    scores = {item.criterion_id: 3 for item in criteria[1:]}
    with pytest.raises(MatrixError):
        compute_weighted_score(scores, criteria)


def test_invalid_score_raises_error() -> None:
    criteria = load_matrix(str(MATRIX_PATH))
    scores = {item.criterion_id: 3 for item in criteria}
    scores[criteria[0].criterion_id] = 2
    with pytest.raises(MatrixError):
        compute_weighted_score(scores, criteria)
