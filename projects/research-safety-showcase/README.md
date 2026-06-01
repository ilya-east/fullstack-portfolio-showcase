# Research Safety Showcase

Safe public slice of a market-research automation system.

The production project contains private strategy research, parameters and live
market-operation code. This public excerpt focuses only on safety boundaries.

## What This Demonstrates

- Live trading is disabled by default.
- Promotion from research to live requires explicit checks.
- Negative edge blocks deployment.
- Risk budgets are validated before execution.
- The behavior is deterministic and covered by tests.

## Run Tests

```bash
PYTHONPATH=src pytest -q
```

