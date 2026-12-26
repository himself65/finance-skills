# Sum-of-the-Parts (SOTP) Valuation

For companies with 2+ reporting segments, SOTP values each segment using pure-play peer multiples, sums them, and compares to market cap to detect conglomerate discount.

Contents: when to use · workflow (segments, peers, multiples, corporate items, discount, catalyst) · example · edge cases

## When to Use SOTP

**Triggers:**
- Company has 2+ reportable operating segments in 10-K / 20-F
- Segments operate in materially different industries (e.g., tech + retail, media + theme parks)
- One segment appears to grow faster or be more valuable than blended multiple suggests
- SOTP analysis suggests >20% upside vs current market cap (meaningful conglomerate discount)
- Plausible catalyst within 12-24 months: activist, strategic review, rumored spin-off, board pressure

**Do not force SOTP when:**
- Segments share heavy operational integration (e.g., vertically integrated manufacturers) — synergies would be destroyed by separation
- Segment disclosures are too coarse to model independently
- No realistic path to value realization (management opposed, no activists)

## Workflow

### Step 1: Extract Segment Financials

From latest 10-K / 10-Q segment disclosure, pull per segment:
- Revenue
- Operating income (EBIT)
- EBITDA (if disclosed, else EBIT + allocated D&A)
- Revenue growth YoY
- Operating margin

Track inter-segment eliminations and unallocated corporate expenses separately.

### Step 2: Identify Pure-Play Peers

For each segment, find 3-5 listed pure-play peers in the same industry. Examples:

| Segment type | Pure-play peers |
|---|---|
| Cloud infrastructure | No large pure play; ORCL, DOCN, CRWV as partial proxies. MSFT, AMZN, and GOOGL trade on group multiples |
| Digital advertising | META, GOOGL, TTD, PINS |
| Streaming | NFLX, SKYD (DTC), DIS (DTC) |
| Theme parks | FUN (merged with Six Flags, 2024), PRKS, DIS (Experiences) |
| Retail (physical) | WMT, TGT, COST, HD |
| Semiconductors (design) | NVDA, AMD, AVGO, MRVL |
| Semiconductor fab | TSM, INTC (IFS), GFS |
| Auto (legacy) | F, GM, STLA |
| Auto (EV) | TSLA, RIVN, LCID |
| Insurance (P&C) | TRV, CB, ALL, PGR |
| Insurance (life) | MET, PRU, LNC |
| Utility (regulated) | DUK, SO, AEP |
| Pharma / biotech | PFE, MRK, LLY, ABBV |

Record peer median EV/EBITDA, EV/Revenue (for growth segments), and P/E.

### Step 3: Apply Multiples

```
segment_EV_i = segment_EBITDA_i × peer_median_EV/EBITDA_i
```

Use EV/EBITDA as default. For high-growth or pre-profit segments, use EV/Revenue.

### Step 4: Adjust for Corporate-Level Items

```
Total EV from segments
− Capitalized corporate costs (annual unallocated cost × blended segment EV/EBITDA; subtracting one year's cost understates it)
− Minority interest (skip if segments were already taken at ownership %)
− Total debt
− Preferred stock
− Pension underfunding
+ Cash & equivalents
+ Non-operating assets (excess real estate, investments, NOLs)
= Equity Value

Implied price = Equity Value / diluted shares
```

### Step 5: Compute Conglomerate Discount

```
discount_pct = (SOTP_price − market_price) / SOTP_price × 100
```

Thresholds:
- `>30%`: large; recheck segment multiples and corporate costs before believing it
- `20-30%`: meaningful; look for a catalyst
- `<20%`: within the error of the method

### Step 6: Identify Catalyst

Conglomerate discount can persist indefinitely without a catalyst. Require at least one of:
- Activist investor filed 13D pushing for breakup
- Management publicly discussed "strategic alternatives" or "portfolio simplification"
- Rumored or announced spin-off / divestiture
- CEO change (new CEOs often simplify)
- Peer transaction highlighting valuation gap
- Board refresh with activist nominees

## Example

Illustrative, invented company with two segments:
- Cloud Platform: $3B rev, 30% growth, 25% EBITDA margin → $0.75B EBITDA
- Legacy Hardware: $5B rev, flat, 15% EBITDA margin → $0.75B EBITDA

Peer multiples:
- Cloud peers median EV/EBITDA: 20x → cloud EV = $15B
- Hardware peers median EV/EBITDA: 8x → hardware EV = $6B

```
Total segment EV = $21B
− Corporate costs  = $2B   ($0.14B a year × 14x blended)
− Net debt         = $2B
= Equity value     = $17B
Shares out         = 250M
Implied SOTP price = $68
Market price       = $42
Discount           = 38%
```

## Edge Cases & Traps

| Issue | Handling |
|---|---|
| Shared costs allocated inconsistently | Read 10-K segment footnote; recalculate if allocation is arbitrary |
| Synergy destruction | Deduct 5-15% of segment EV for operational coupling (shared sales, shared R&D) |
| Tax leakage on spin-off / divestiture | Factor 10-20% of realized value as tax cost |
| Minority interest in a segment | Multiply segment EV by parent's ownership %, and do not subtract that minority interest again |
| Hidden liabilities (env, pension, litigation) | Review 10-K footnotes; subtract estimated NPV |
| Persistent discount with no catalyst | Report the discount, and state that no catalyst is visible |
| Peer group too narrow | Use broader set to avoid anchoring on inflated comps |
| Segment EBITDA before stock comp | Reconcile — SaaS peers may be post-SBC, industrial peers pre-SBC |
