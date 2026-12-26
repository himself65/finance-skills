# DCF Methodology — Detailed Reference

Expands on the summary in SKILL.md. Use this when building the DCF build table or when the user asks for industry-specific treatment.

Contents: when DCF is appropriate · projection model · WACC · terminal value · equity bridge · sensitivity and scenarios · industry-specific guidance · common pitfalls

## When DCF Is Appropriate

**Good fit:**
- Mature companies with predictable cash flows
- Companies whose revenue and margin trajectory can be estimated within a reasonable confidence band
- Strategic valuations requiring intrinsic value assessment
- Cross-checking a relative valuation

**Poor fit:**
- Pre-revenue / early-stage (no cash flow history)
- Banks, insurance (use DDM or excess return model)
- REITs (use NAV)
- Highly cyclical businesses without a clear cycle baseline — use mid-cycle earnings instead

## Projection Model (5-Year Explicit Forecast)

### Revenue projection

1. Compute the historical CAGR (yfinance returns 4 annual periods, sometimes 5 with the oldest empty).
2. Pull analyst consensus from `yfinance.Ticker.revenue_estimate`. Row `0y` is the current, unreported fiscal year (Y1) and `+1y` is Y2. Starting Y1 from `+1y` skips a year of growth.
3. Consider industry growth, competitive position, and company guidance.
4. From Y2, fade linearly toward the terminal growth rate + 1%.

```
Revenue_t = Revenue_{t-1} × (1 + g_t)
```

### EBIT and Free Cash Flow Build

```
Revenue
- COGS                          → historical gross margin trend
= Gross Profit
- SG&A                          → historical SG&A % of revenue
- R&D                           → historical R&D % of revenue
- Other OpEx
= EBIT (Operating Income)

FCFF = EBIT × (1 − Tax Rate)
     + Depreciation & Amortization
     − Capital Expenditures
     − Increase in Net Working Capital
```

Stock-based compensation stays inside EBIT as a cost. Add it back only if the user asks, and show the value both ways.

### Assumption checklist (state explicitly)

| Assumption | How to derive | Typical range |
|---|---|---|
| Tax rate | Effective tax rate from historicals | 15–25% US; use statutory if unreliable |
| D&A | % of revenue or PP&E schedule | 3–8% revenue for most; 15–25% for telecom/utilities |
| CapEx | % of revenue; split maintenance vs growth if possible | 3–8% SaaS; 8–15% industrials; 15–25% telecom |
| NWC change | (Current assets − cash and short-term investments) − (current liabilities − short-term debt), as % of revenue × Δrevenue | Set a negative ratio to 0: deferred-revenue and payables inflows stop when growth does |

yfinance's cash-flow row `Change In Working Capital` is signed (negative = cash used), so taking its absolute value turns an inflow into a cost. It is also volatile (AAPL: +3.7B to −25.0B across 2024-2025), so the template derives NWC from the balance sheet.

## WACC Calculation

```
WACC = (E/V) × Ke + (D/V) × Kd × (1 − Tax Rate)
```

### Cost of Equity (CAPM)

```
Ke = Risk-Free Rate + Beta × Equity Risk Premium + Size Premium (if applicable)
```

| Component | Source | Typical range |
|---|---|---|
| Risk-free rate | 10-year US Treasury | Live |
| Equity risk premium | Damodaran monthly implied ERP | See `wacc_erp_rates.md` |
| Beta | yfinance `info['beta']` (levered) | 0.6–2.0 |
| Size premium | Off by default | See `wacc_erp_rates.md` |

### Cost of Debt

See the rules and spread table in `wacc_erp_rates.md`.

### Capital structure

Use **market** values:
- E = market cap
- D = total debt (balance sheet)
- V = E + D

## Terminal Value

### Method 1: Perpetuity Growth (Gordon Growth)

```
TV = FCFF_5 × (1 + g) / (WACC − g)
```

- Terminal growth `g`: 2–3% typical; must not exceed long-term GDP (~2.5% US, ~3–4% EM).
- TV normally represents 60–80% of total EV; flag it outside 45–85%.
- With mid-year cash flows, multiply the Gordon TV by `(1 + WACC)^0.5`. Do not apply that factor to an exit-multiple TV.

### Method 2: Exit Multiple

```
TV = EBITDA_5 × exit EV/EBITDA multiple
```

- Use current peer trading multiples as reference.
- Today's peer multiple prices in today's growth, so it overstates value for a company that has slowed by Y5. Check the growth it implies: `g = (TV × WACC − FCFF_mid) / (TV + FCFF_mid)`, with `FCFF_mid = FCFF_5 × (1 + WACC)^0.5`. Above about 4%, use Gordon alone.

## Bridge to Equity Value

```
t_k        = years from today to the middle of the un-elapsed part of fiscal year k
PV of FCFF = Σ (un-elapsed share of year k) × FCFF_k / (1 + WACC)^t_k
PV of TV   = TV / (1 + WACC)^(years from today to the end of year N)

Enterprise Value = PV of FCFF + PV of TV
+ Cash and short-term investments
+ Long-term marketable securities and equity investments
− Debt (excluding operating leases for US GAAP filers, including leases for IFRS filers)
− Minority interest
− Preferred stock
= Equity Value

Implied share price = Equity Value / diluted shares outstanding (all share classes)
```

Loss-making companies report diluted = basic shares, because options and RSUs are anti-dilutive. For them, add in-the-money options (treasury stock method), RSUs, and in-the-money convertibles from the 10-Q.

## Sensitivity & Scenarios

Build the grid and the scenarios with the same function as the base case, including the same terminal-value method. If the grid's center cell does not equal the headline DCF price, the table is wrong. Lever sizes are in SKILL.md Step 7.

## Industry-Specific Guidance

### Technology / SaaS
- EV/Revenue often more meaningful than P/E if not yet profitable.
- Key metrics: ARR growth, net dollar retention (NRR), Rule of 40 (growth% + FCF margin ≥ 40).
- CapEx light (3–8% rev); R&D heavy (15–30%).
- SBC is material: value it as a cost, and show SBC as % of revenue.
- Terminal growth: 2–3%, even for category leaders. Give leaders a longer fade instead of a higher perpetual rate.

### Retail / E-commerce
- Revenue = same-store sales growth + new store openings (physical) OR GMV growth (digital).
- Working capital matters: inventory turns, payables.
- Split CapEx: maintenance (existing) vs growth (new stores/fulfillment).
- Normalize for one-time charges (store closures, write-downs).

### Financial Services (Banks / Insurance)
- Standard DCF is wrong. Use DDM or excess return model.
- If forced: project NII, provisions, non-interest income separately.
- Discount rate = cost of equity only (debt is operational).

### Healthcare / Pharma
- Separate existing portfolio from pipeline.
- Key risk: patent cliffs, FDA approval probability.
- R&D: 15–25% of revenue.
- Biotech: risk-adjust pipeline NPV by phase success probability.

### Energy (Oil & Gas)
- Revenue tied to commodity prices — use strip pricing or scenarios.
- High CapEx; distinguish development vs exploration.
- Depletion accounting differs from standard D&A.
- Terminal value very sensitive to long-term price deck.

### Manufacturing / Industrial
- Cyclical — use mid-cycle earnings for normalization.
- CapEx 8–15% of revenue.
- Working capital swings with cycle — use through-cycle averages.
- WACC 8–11% typical.

### Consumer Goods (CPG)
- Stable, predictable — good DCF candidates.
- Distinguish organic vs M&A growth.
- Watch gross margin trends, A&P spend, input costs.

### Telecommunications
- High CapEx (15–25%) for network buildout.
- Recurring revenue, low churn — good for DCF.
- Spectrum costs lumpy.
- WACC 7–9% for large incumbents.

### Real Estate / REITs
- Use NAV as primary; DCF supplementary.
- Project NOI instead of FCF.
- Cap rate replaces WACC at property level.
- Distinguish maintenance vs growth CapEx.

### Media / Streaming
- Subscriber growth × ARPU drives revenue.
- Content spend dominant cost — capitalize vs expense debate matters.
- Path to profitability > current margin for growth-stage.
- High operating leverage at scale.

## Common Pitfalls

- **Terminal value dominance**: If TV > 85% of EV, model is really a multiple-expansion bet. Disclose.
- **Growth > WACC**: Breaks Gordon formula. Cap `g` below WACC.
- **Inconsistent tax rates**: Historical effective rate may include one-offs. Cross-check with statutory.
- **SBC**: Expensing SBC covers future grants, and diluted shares cover grants already made. Doing both is correct, not double counting. Adding SBC back while holding the share count flat ignores the cost entirely.
- **Depreciation above capex forever**: Acquisitive companies (CRM, JNJ) show D&A far above capex because of acquired intangibles. The cash flow is right only if growth needs no further acquisitions; if it does, subtract typical acquisition spend.
- **Stale beta**: yfinance beta may be 5-year or 3-year. For recent IPOs or post-restructuring businesses, compute fresh.
- **Ignoring minority interest / preferred**: These are claims on EV ahead of common equity. Always subtract.
- **Circular WACC**: WACC uses market cap → which is what we're trying to estimate. For IPOs or controversial names, iterate or use target capital structure.
