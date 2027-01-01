# Metrics & Experiments

## North-star metrics (utility, not price)
Activation rate, D7/D30 retention, utility circulation, courses
completed, charity modeled, agent tasks completed + approval rate,
support resolution time, economy health score.

## Instrumentation
- Event taxonomy in shared/analytics-events.ts (numeric/boolean
  props only, privacy-preserving).
- Aggregate analytics with k-anonymity suppression; no individual
  tracking profiles for sale, ever.
- Investors monitor shows the same operational metrics publicly —
  one source of truth, no hype metrics.

## Experiments
- Hypothesis first, one variable, pre-registered success metric,
  guardrail metrics (retention, complaints, spending caps hit).
- No experiments on: child safety, charity honesty, agent approval
  gates, quiet hours, anti-dark-pattern rules. Those are values,
  not variables.
- Feature-flag rollout with deterministic bucketing; kill switch on
  every experiment.
