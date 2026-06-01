from __future__ import annotations

from dataclasses import dataclass
from enum import StrEnum


class Environment(StrEnum):
    RESEARCH = "research"
    PAPER = "paper"
    LIVE = "live"


@dataclass(frozen=True)
class StrategyReport:
    name: str
    sample_size: int
    expected_edge_bps: float
    max_drawdown_bps: float
    passed_forward_window: bool


@dataclass(frozen=True)
class PromotionDecision:
    allowed: bool
    reason: str


@dataclass(frozen=True)
class SafetyGate:
    live_enabled: bool = False
    min_sample_size: int = 200
    min_expected_edge_bps: float = 2.0
    max_drawdown_bps: float = 80.0

    def evaluate(self, report: StrategyReport, target: Environment) -> PromotionDecision:
        if target == Environment.LIVE and not self.live_enabled:
            return PromotionDecision(False, "live execution is disabled")

        if report.sample_size < self.min_sample_size:
            return PromotionDecision(False, "not enough observations")

        if report.expected_edge_bps < self.min_expected_edge_bps:
            return PromotionDecision(False, "expected edge is too small")

        if report.max_drawdown_bps > self.max_drawdown_bps:
            return PromotionDecision(False, "drawdown exceeds risk budget")

        if not report.passed_forward_window:
            return PromotionDecision(False, "forward validation failed")

        return PromotionDecision(True, "promotion allowed")

