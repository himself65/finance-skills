# hormuz-strait

Strait of Hormuz monitoring for energy market and geopolitical risk research via the [Hormuz Strait Monitor](https://hormuzstraitmonitor.com) dashboard API.

## What it does

Fetches the current status of the Strait of Hormuz and presents a risk briefing covering:

- **Strait status** — open, restricted, or closed, with duration and description
- **Ship traffic** — current transits, 24h count, and percent of normal baseline
- **Oil price impact** — Brent crude price with 24h change and trend
- **Stranded vessels** — count by type (tankers, bulk, other) with daily change
- **Insurance risk** — war risk premium level, percentage, and multiplier vs. normal
- **Cargo throughput** — daily DWT vs. average with 7-day trend
- **Diplomatic status** — current situation, parties involved, and headline
- **Global trade impact** — percent of world oil/LNG at risk, daily cost, affected regions, alternative routes, and supply chain disruption
- **Crisis timeline** — chronological events, when the API includes them (missing as of December 2026)
- **Tanker freight rates** — VLCC benchmark rate vs. pre-crisis baseline with trend
- **Latest news** — recent articles with sources and links

**This skill is read-only.** No authentication required — uses the public dashboard API.

The monitor does not publish its sources, and some fields contradict each other. The skill checks the response, flags those fields, and confirms major events with a web search.

## Triggers

- "Hormuz status", "Strait of Hormuz", "is Hormuz open"
- "shipping through the Gulf", "Persian Gulf tanker traffic"
- "oil chokepoint", "war risk premium", "Hormuz crisis"
- "energy supply chain risk", "oil transit disruption", "Middle East shipping"
- Any mention of Hormuz or Persian Gulf in context of oil, shipping, or geopolitical risk

## Platform

Works on agents with shell access and outbound HTTP (Claude Code, Codex, and similar). Requires `curl` and Python 3.8+. Claude.ai's sandbox restricts network access.

## Setup

```bash
# Choose finance-data-providers when prompted.
npx plugins add himself65/finance-skills

# Or install just this skill
npx skills add himself65/finance-skills --skill hormuz-strait
```

See the [main README](../../../../README.md) for more installation options.

## Reference files

- `references/api_schema.md` — Complete API response schema with field descriptions and data types
