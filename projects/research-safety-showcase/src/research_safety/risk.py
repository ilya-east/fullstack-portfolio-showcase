from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class RiskBudget:
    max_position_pct: float
    max_daily_loss_pct: float
    max_open_positions: int

    def validate(self) -> None:
        if not 0 < self.max_position_pct <= 5:
            raise ValueError("max_position_pct must be in (0, 5]")
        if not 0 < self.max_daily_loss_pct <= 3:
            raise ValueError("max_daily_loss_pct must be in (0, 3]")
        if not 1 <= self.max_open_positions <= 10:
            raise ValueError("max_open_positions must be in [1, 10]")


def negative_edge_blocker(expected_edge_bps: float, cost_bps: float) -> bool:
    return expected_edge_bps <= cost_bps

