import pytest

from research_safety.gate import Environment, SafetyGate, StrategyReport
from research_safety.risk import RiskBudget, negative_edge_blocker


def good_report() -> StrategyReport:
    return StrategyReport(
        name="demo",
        sample_size=500,
        expected_edge_bps=4.2,
        max_drawdown_bps=35,
        passed_forward_window=True,
    )


def test_live_is_disabled_by_default():
    decision = SafetyGate().evaluate(good_report(), Environment.LIVE)

    assert decision.allowed is False
    assert "disabled" in decision.reason


def test_paper_promotion_can_pass():
    decision = SafetyGate().evaluate(good_report(), Environment.PAPER)

    assert decision.allowed is True


def test_negative_edge_blocks_candidate():
    assert negative_edge_blocker(expected_edge_bps=1.2, cost_bps=1.5) is True


def test_risk_budget_rejects_unsafe_position_size():
    with pytest.raises(ValueError):
        RiskBudget(max_position_pct=25, max_daily_loss_pct=1, max_open_positions=2).validate()

