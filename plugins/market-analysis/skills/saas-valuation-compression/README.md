# saas-valuation-compression

Analyze SaaS company valuation compression between funding rounds.

## What it does

This skill researches a SaaS company's funding history and computes ARR-based valuation multiples at each round, then explains the compression (or expansion) using a structured framework:

- **Data gathering** — funding rounds, valuations, ARR, lead investors via web search
- **Compression metrics** — ARR multiple change, valuation growth decomposition
- **Cause attribution** — macro/ZIRP, growth deceleration, narrative shifts, AI premium, competitive dynamics
- **Visualization** — metric cards, line charts, bar charts, and peer comparisons
- **Prose summary** — one-sentence verdict, primary cause, comparable context, forward implications

## Triggers

- "valuation compression" or "ARR multiple" analysis
- "round-to-round valuation" comparisons
- "why did the multiple compress/expand"
- Comparing a company's funding rounds
- Any multi-round SaaS valuation analysis

## Known benchmarks

`references/benchmarks.md` holds dated reference data: public, private M&A, and venture-round SaaS multiples with sources, public SaaS drawdowns in the 2026 software selloff, and round pairs for Vercel, WorkOS, Miro, Stripe, and HashiCorp. Refresh it when the snapshot goes stale.

## Reference files

- `references/benchmarks.md` — Dated SaaS multiples, 2026 public SaaS drawdowns, and known round-pair comparables

## Platform

Works on **All** platforms (Claude.ai, Claude Code, and other supported agents). Uses web search for data gathering. Charts render inline where the host supports it; otherwise the skill falls back to tables.

## Setup

```bash
# Choose finance-market-analysis when prompted.
npx plugins add himself65/finance-skills

# Or install just this skill
npx skills add himself65/finance-skills --skill saas-valuation-compression
```

See the [main README](../../../../README.md) for more installation options.
