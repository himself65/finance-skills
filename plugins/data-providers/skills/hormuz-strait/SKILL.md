---
name: hormuz-strait
description: >
  Check the live status of the Strait of Hormuz from the Hormuz Strait Monitor
  dashboard: open, restricted, or closed status, tanker transits vs normal, stranded
  vessels, Brent price impact, war-risk insurance levels, cargo throughput, tanker
  freight rates, diplomatic developments, and global trade impact. Use this skill
  whenever the user asks about the Strait of Hormuz or the Persian Gulf in the context
  of oil, shipping, or geopolitical risk — whether Hormuz is open, chokepoint or
  transit disruption, Gulf tanker traffic, war-risk premiums, Middle East shipping
  routes, or energy supply-chain risk.
---

# Hormuz Strait Monitor Skill

Fetches the current status of the Strait of Hormuz from the [Hormuz Strait Monitor](https://hormuzstraitmonitor.com) dashboard API. Covers shipping transits, oil prices, stranded vessels, insurance risk, diplomatic status, global trade impact, and crisis timeline.

**This skill is read-only.** It fetches public dashboard data — no authentication required.

---

## Step 1: Fetch Dashboard Data

This fetches the dashboard, checks it for gaps and contradictions, and prints the data:

```bash
f=$(mktemp) && curl -sf -m 30 https://hormuzstraitmonitor.com/api/dashboard -o "$f" && python3 - "$f" <<'PY'
import json, sys
r = json.load(open(sys.argv[1]))
if not r.get("success"): sys.exit("API returned success=false")
d = r["data"]; g = lambda s, k: (d.get(s) or {}).get(k)
def differs(a, b): return None not in (a, b) and abs(a - b) > max(1, 0.05 * abs(b))
warn = []
expected = ["straitStatus", "shipCount", "oilPrice", "strandedVessels", "insurance", "throughput",
            "diplomacy", "globalTradeImpact", "tankerRates", "news"]
if m := [s for s in expected if not d.get(s)]: warn.append(f"sections missing: {m}")
cur, base = g("tankerRates", "currentRate"), g("tankerRates", "preCrisisRate")
if cur and base:
    pct = (cur / base - 1) * 100
    if differs(g("tankerRates", "changePercent"), pct):
        warn.append(f"tankerRates.changePercent={g('tankerRates', 'changePercent')} but the rates imply {pct:.0f}%")
n, t = g("shipCount", "normalDaily"), g("shipCount", "last24h")
if n and t is not None and differs(g("shipCount", "percentOfNormal"), 100 * t / n):
    warn.append(f"shipCount.percentOfNormal disagrees with last24h/normalDaily = {100 * t / n:.0f}%")
if g("straitStatus", "status") != "OPEN" and g("strandedVessels", "total") == 0:
    warn.append("strandedVessels is 0 while the strait is not open: treat as not reported")
dates = [x["publishedAt"][:10] for x in d.get("news") or [] if x.get("publishedAt")]
print("newest news:", max(dates, default="none"), "| diplomacy date:", g("diplomacy", "date"))
print("WARNINGS:", *(warn or ["none"]), sep="\n- ")
print(json.dumps(d, indent=1, ensure_ascii=False))
PY
```

If the request fails, tell the user the monitor is unavailable and use web search for the current status. Do not fall back to the site's homepage text: its static HTML describes April 2026 (seen 2026-12-26).

### What the API gets wrong

The site says its data is "updated hourly from multiple sources" but does not name them, so treat the figures as estimates. Seen on 2026-12-26:

- **`lastUpdated` and `timestamp` are the time of your request, not of the data.** Judge freshness from the "As of" date in `straitStatus.description`, `diplomacy.date`, and the newest `news[].publishedAt`.
- **`status` can understate the situation.** It said `RESTRICTED` while the description said "effectively closed to normal commercial traffic". Read both and lead with the description.
- **`strandedVessels` was all zeros during the disruption.** Report it as not available rather than "no stranded vessels".
- **`tankerRates.changePercent` contradicted its own rates.** Recompute it from `currentRate` and `preCrisisRate`.
- **`additionalCostPerVessel` was 650 where the text said $650k**, so it is in thousands of USD. Quote the text.
- **`crisisTimeline` was missing.** Build a timeline from `straitStatus.description`, `diplomacy.summary`, and the news instead, or say it is unavailable.

For a consequential question (is it open, did something just happen), confirm the status and any major event with a web search and cite that source too. News items include unverified claims by the parties, so attribute them.

---

## Step 2: Identify What the User Needs

Match the user's request to the relevant data sections. If the user asks for a general status update, present all sections. If they ask about something specific, focus on the relevant section(s).

| User Request | Data Section | Key Fields |
|---|---|---|
| General status / "is Hormuz open?" | `straitStatus` | `status`, `since`, `description` |
| Ship traffic / transit count | `shipCount` | `currentTransits`, `last24h`, `normalDaily`, `percentOfNormal` |
| Oil price impact | `oilPrice` | `brentPrice`, `change24h`, `changePercent24h`, `sparkline` (daily prices, oldest first) |
| Stranded / stuck vessels | `strandedVessels` | `total`, `tankers`, `bulk`, `other`, `changeToday` |
| Insurance / war risk | `insurance` | `level`, `warRiskPercent`, `normalPercent`, `multiplier` |
| Cargo throughput | `throughput` | `todayDWT`, `averageDWT`, `percentOfNormal`, `last7Days` |
| Diplomatic situation | `diplomacy` | `status`, `headline`, `parties`, `summary` |
| Global trade impact | `globalTradeImpact` | `percentOfWorldOilAtRisk`, `estimatedDailyCostBillions`, `affectedRegions`, `lngImpact`, `alternativeRoutes`, `supplyChainImpact` |
| Crisis timeline / events | `crisisTimeline` | `events[]` with `date`, `type`, `title`, `description` (optional section) |
| Tanker freight rates / VLCC rates | `tankerRates` | `currentRate`, `preCrisisRate`, `changePercent`, `route`, `vesselType`, `trend`, `unit` |
| Latest news | `news` | `title`, `source`, `url`, `publishedAt`, `description` |

---

## Step 3: Present the Data

Format the results clearly for financial research. Adapt the presentation based on what the user asked for.

### General status briefing (default)

When the user asks for a general update, cover these sections — a line each while shipping is operating normally, more depth wherever there is active disruption:

1. **Strait Status** — lead with the status, how long it's been in that state, and the description
2. **Ship Traffic** — current transits, last 24h count, and percent of normal
3. **Oil Price** — Brent price with 24h change
4. **Stranded Vessels** — total count broken down by type, with today's change
5. **Insurance Risk** — risk level, war risk premium percentage, and multiplier vs. normal
6. **Cargo Throughput** — today's DWT vs. average, percent of normal
7. **Diplomatic Status** — current status, headline, and brief summary
8. **Global Trade Impact** — percent of world oil at risk, estimated daily cost, and top affected regions
9. **Tanker Freight Rates** — current VLCC rate on the benchmark route vs. pre-crisis baseline, with trend direction

### Formatting guidelines

- Use tables for structured data (vessel counts, affected regions, alternative routes)
- Highlight abnormal values — if `percentOfNormal` is below 80% or above 120%, call it out
- For `oilPrice.sparkline` and `throughput.last7Days`, describe the trend rather than listing raw numbers
- `brentPrice` can differ from exchange futures; for a tradable Brent price use a market-data skill
- For news items, include the source and link
- For crisis timeline events, present chronologically with event type labels

### Risk assessment

Give a brief risk assessment. `insurance.level` runs `NORMAL`, `ELEVATED`, `HIGH`, `CRITICAL`, `EXTREME`; quote the war-risk percentage and multiplier with it.

If the strait status is anything other than fully open, highlight:
- The estimated daily cost to global trade
- Which regions are most affected and their oil dependency
- Available alternative routes with additional transit days and cost
- LNG impact if applicable
- SPR (Strategic Petroleum Reserve) status in days

---

## Step 4: Respond to the User

- Lead with the most important information: strait status and any active disruption
- State the date the content describes (see Step 1), not `lastUpdated`, and mention any warning that affects a figure you quote
- If the situation is elevated or worse, proactively include the global trade impact summary
- Keep the response concise for routine "all clear" statuses; expand for active incidents
- Add a disclaimer: figures are estimates from Hormuz Strait Monitor, which does not publish its sources

---

## Reference Files

- `references/api_schema.md` — Complete API response schema with field descriptions and data types

Read the reference file when you need exact field names or data type details.
