# VC Investor Due Diligence Framework

Detailed evaluation criteria for assessing a startup as a potential venture investment. Organized by stage — earlier stages weight team and market heavier, later stages weight metrics and unit economics heavier.

Contents: market · product and traction · unit economics (shared benchmarks) · round data · team · defensibility · verdict

Benchmarks without a source below are common investor rules of thumb. Treat them as orientation, not pass/fail lines.

---

## 1. Market Opportunity

### Market Size

Rough venture-scale bar: $1B+ TAM, $100M+ realistically serviceable near term, and a credible path to $10M+ ARR. Estimate top-down (industry reports, public comp revenue) and bottom-up (number of potential customers × average deal size); if the two do not converge, say which one you trust.

### Market Timing

- **Why now?** — What changed (technology, regulation, behavior, cost curve) that makes this possible today but not 5 years ago?
- **Secular tailwinds** — Is the market growing regardless of this company? (e.g., cloud migration, AI adoption, remote work)
- **Headwinds** — Regulatory risk, platform dependency, cyclical exposure

### Green Flags
- Market growing >20% annually
- Clear "why now" with structural shifts
- Multiple adjacent markets to expand into
- Winner-take-most dynamics

### Red Flags
- Market is shrinking or saturated
- "If only X% of a huge market" reasoning (lazy TAM)
- Heavy regulatory uncertainty with no clear path
- Market exists only because of a temporary condition

---

## 2. Product & Traction

### Product-Market Fit Signals

| Signal | Strong PMF | Weak PMF |
|--------|-----------|----------|
| Organic growth | >40% of new users from word-of-mouth | Almost all paid acquisition |
| Retention | Consumer: D30 above ~25-30% and the curve flattens. B2B SaaS: annual gross revenue retention above ~90% | Curve keeps falling after onboarding |
| NPS | >50 | <20 |
| Usage frequency | Daily/weekly active use | Monthly or declining |
| Customer pull | Customers asking for features, integrating deeply | Need heavy sales/success effort to retain |

### Growth Metrics by Stage

| Stage | Key metric | Good benchmark |
|-------|-----------|----------------|
| Pre-seed / Seed | User growth rate | >15% MoM |
| Series A | Revenue growth | >3x YoY, $1-3M ARR |
| Series B | Revenue growth + efficiency | >2.5x YoY, $5-15M ARR, improving unit economics |
| Series C+ | Path to profitability | >$20M ARR, positive unit economics, clear path to FCF |

### Engagement Depth
- How much of the product do users actually use?
- What's the "aha moment" and how quickly do users reach it?
- Is usage expanding within accounts (land-and-expand)?

---

## 3. Unit Economics

### Key Metrics

| Metric | Formula | Good benchmark |
|--------|---------|----------------|
| CAC payback | CAC / (monthly ARPU × gross margin) | <12 months strong, 12-18 normal, >24 concerning. B2B software median: 16 months in 2025 |
| LTV | ARPU × gross margin × (1/churn rate) | LTV:CAC > 3:1 |
| Gross margin | (Revenue - COGS) / Revenue | ~75-80% for SaaS. AI products often run lower because of inference cost: check that inference and free-tier usage are in COGS |
| Burn multiple | Net burn / net new ARR | <1x excellent, 1-1.5x great, 1.5-2x good, 2-3x suspect, >3x bad (David Sacks's scale) |
| Magic number | Net new ARR / prior-quarter S&M spend, both quarterly | >1.0 strong, 0.5-1.0 fine, <0.5 weak |
| Net dollar retention | (Starting ARR + expansion − contraction − churn) / starting ARR, same cohort over 12 months | >110% for B2B SaaS, >100% for SMB. 2025 medians: 98% seat-based, 108% usage-based |
| Rule of 40 | Revenue growth % + FCF margin % | >40%; not meaningful below ~$10M ARR |

2025 medians are from the Benchmarkit 2026 survey of 342 B2B software companies, [via Aleph](https://www.getaleph.com/blog/2026-saas-benchmarks-takeaways).

**ARR quality:** ask what the number contains. Pilots, one-off services, usage run-rate (best month × 12), and signed-but-not-live contracts are often reported as ARR, above all at AI companies.

### Burn & Runway

- Months of cash left at current net burn, and whether burn is accelerating
- Compare runway with the time a next round now takes, not with a flat 18 months (see below); <12 months is the danger zone

### Round data (Carta, Q3 2026, US)

| | Seed | Series A | Series B | Series C |
|---|---|---|---|---|
| Median valuation, 2026 to date | $19.7M | $63.3M | up 25% on 2025 | record high |
| Median time to the next round | 664 days | 746 days | 710 days | — |
| Median dilution, software, 2025 primary rounds (excludes SAFE conversions) | 19.5% | 18% | 15% | 10% |

Also in Q3 2026: 13% of rounds were down rounds, and 32% of 2026 Series A rounds were bridges. AI companies price well above these medians, so split AI from non-AI when you look up comparables.

Sources: [Carta Q3 2026](https://carta.com/data/state-of-private-markets-q3-2026-full-report/) via [SaaStr](https://www.saastr.com/5-interesting-learnings-from-cartas-q3-2026-data-100b-raised-in-six-months-21-fewer-deals-and-1-in-3-series-a-rounds-is-a-bridge/), and Carta's 2025 annual fundraising benchmarks. Look up the current quarter before using them in a verdict.

---

## 4. Team Assessment

### Founder Evaluation

| Criteria | What to assess |
|----------|---------------|
| Founder-market fit | Do they have unfair insight into this problem? Domain expertise, lived experience, or unique technical capability |
| Technical depth | Can the team build the product without outsourcing core IP? |
| Execution speed | Velocity of shipping — how much have they built with how little? |
| Resilience | Have they navigated adversity before? How do they handle setbacks? |
| Storytelling | Can they recruit, fundraise, and sell with conviction? |
| Coachability | Do they take feedback? Do they learn fast? |

### Team Composition

- **CTO / technical co-founder** — Essential for technical products; red flag if all business people
- **Full-stack founding team** — Ideally covers product, engineering, and distribution
- **Early hires** — Quality of first 10-20 hires signals judgment and network
- **Advisor/board quality** — Who's helping them? Domain experts or just check-writers?

### Red Flags
- Solo non-technical founder building a technical product
- Founder team that hasn't worked together before (for first-time founders)
- High executive turnover early on
- Founders with pattern of starting and quickly abandoning companies

---

## 5. Defensibility & Moats

Rate each claimed moat by evidence, strongest first: network effects, switching costs, proprietary data, brand or community, scale economies, regulatory or IP. Execution speed is not a durable moat unless it is being converted into one of these. For data moats, ask whether the data improves the product measurably and whether a competitor could buy or synthesize it.

### Competitive Dynamics
- Who are the direct competitors? Indirect competitors?
- What happens if a big tech company, or the AI model provider the product is built on, ships this as a feature?
- Is there a platform risk (building on top of someone else's platform)?

---

## 6. Investment Verdict Framework

### Scoring

Rate each area 1-5:

| Area | Weight (Seed) | Weight (Series A+) |
|------|--------------|-------------------|
| Market | 30% | 20% |
| Team | 30% | 20% |
| Product/Traction | 20% | 30% |
| Unit Economics | 10% | 20% |
| Defensibility | 10% | 10% |

### Verdict Scale

| Verdict | Meaning |
|---------|---------|
| **Strong Invest** | Exceptional across most dimensions, clear path to venture-scale returns |
| **Lean Invest** | Good opportunity with manageable risks, worth deeper diligence |
| **Lean Pass** | Interesting but significant concerns in 1-2 critical areas |
| **Strong Pass** | Fundamental issues in market, team, or business model |
