---
name: company-valuation
description: >
  Estimate a public company's intrinsic value with DCF, relative (peer multiple), and
  sum-of-the-parts (SOTP) methods, then blend them into an implied share price with
  upside/downside vs the market price, a WACC and terminal-growth sensitivity grid,
  and bull/base/bear scenarios. Use this skill whenever the user asks what a company
  or ticker is worth: fair value, intrinsic value, implied share price, a price target
  from fundamentals, whether it is overvalued or undervalued, building a DCF (WACC,
  terminal value, discounted cash flow), EV/EBITDA or P/E based targets, peer
  comparison valuation, or SOTP and conglomerate discounts. Run the model rather than
  answering valuation questions from memory.
---

# Company Valuation

If your host has not already executed the shell probes below (for example, in Codex), run the commands inside the `!` wrappers with its shell tool before choosing a setup path. Use the actual output; if shell access is unavailable, report that limitation.

Triangulates intrinsic value via three methods, then blends them to an implied share price:

1. **DCF** — FCFF projection, discount at WACC, terminal value.
2. **Relative** — apply peer median P/E, EV/Revenue, EV/EBITDA.
3. **SOTP** — when 2+ distinct reporting segments exist, value each at pure-play peer multiples.

Always present a WACC × terminal-growth sensitivity table and Bull/Base/Bear scenarios.

**Disclaimer**: Research/educational output. Not financial advice.

---

## Step 1: Detection Flow

**Environment status:**

```
!`python3 -c "exec('try:\n import yfinance, numpy, pandas\n print(\'YFIN_OK\')\nexcept Exception:\n print(\'YFIN_MISSING\')')"`
```

```
!`python3 -c "exec('try:\n import yfinance as yf\n t=yf.Ticker(\'^TNX\')\n p=t.history(period=\'5d\')[\'Close\'].dropna().iloc[-1]\n print(f\'RF_10Y={p/100:.4f}\')\nexcept Exception:\n print(\'RF_FETCH_FAIL\')')"`
```

**Decision tree:**

| Condition | Method path |
|---|---|
| `YFIN_OK` | **Path A** (primary): yfinance for financials + peer multiples |
| `YFIN_MISSING` | **Path B**: pip-install yfinance, then Path A. `python3 -m pip install -q yfinance numpy pandas`. If pip refuses with `externally-managed-environment` (Homebrew and most Linux system Pythons), create a virtual environment with `python3 -m venv`, install there, and run the scripts with its Python. |
| `RF_FETCH_FAIL` | Use the dated fallback in `references/wacc_erp_rates.md` and note the stale risk-free rate in output |

If `RF_10Y=` printed, that value is `RF` in Step 3.

---

## Step 2: Choose Methods & Set Defaults

### Method applicability

| Company type | DCF | Relative | SOTP | Fallback |
|---|---|---|---|---|
| Mature cash-flow (CPG, telecom, utilities) | ✅ primary | ✅ | ❌ | — |
| High-growth SaaS / software | ✅ with care | ✅ primary | ❌ | Use EV/Revenue + Rule of 40 |
| Multi-segment conglomerate | ✅ | ✅ | ✅ primary | See `references/sotp.md` |
| Banks / insurance | ❌ | ✅ (P/B, P/TBV) | ❌ | DDM or excess return; note in output |
| Pre-revenue | ❌ | EV/Revenue only | ❌ | Flag low confidence |
| REITs | ❌ | ✅ (P/FFO, P/AFFO) | ❌ | NAV-based |
| Cyclicals (energy, semis, industrials) | ✅ on mid-cycle | ✅ | sometimes | Normalize through-cycle |

### Defaults table

Settle every parameter before pulling data — these defaults apply unless the user overrides them.

| Parameter | Default | Rationale |
|---|---|---|
| Projection horizon `N` | 5 years | For a fast grower a longer horizon is defensible, but only with a stated fade: a 10-year linear fade from NVDA-like 70% growth compounds to impossible revenue |
| Terminal growth `g` | 2.5% | ~ long-run US GDP |
| Risk-free rate `rf` | Live 10Y UST from Step 1, else the dated fallback in `references/wacc_erp_rates.md` | Current cost of capital anchor |
| Equity risk premium `erp` | Damodaran's latest monthly implied ERP (4.62% on Dec 1, 2026) | Look up the current month; a long-run average paired with a live `rf` mixes regimes |
| Beta | `info['beta']`; if it is missing or more than 0.5 from the sector beta, average it with the sector beta | Single-stock regressions are noisy; a 0.2 beta on a pharma major gives a WACC near the Treasury yield |
| Cost of debt `kd` | `interest_expense / total_debt`, floored at `rf` + 0.4%; else `rf` + 1.1% | Old coupons understate today's borrowing cost; 0.4% / 1.1% are AAA / BBB spreads |
| Tax rate | 3-yr median effective rate, floored 15%, capped 30% | Strips out one-offs |
| Margin assumptions | 3-yr median of each ratio | Smooths cyclical noise |
| SBC treatment | Real cost: leave it in EBIT, do not add it back | Adding it back overstates value; if the user wants the add-back, show both |
| Peer count | 4-6 | Balances signal vs noise |
| Peer multiple | Median (not mean) | Robust to outliers |
| Method weights (no SOTP) | DCF 50% / Relative 50% | Equal triangulation |
| Method weights (with SOTP) | DCF 40% / Relative 30% / SOTP 30% | SOTP gets weight when applicable |
| Cash-flow timing | Mid-year, counted from today | The last fiscal year may have ended up to 14 months ago |
| Sensitivity grid | WACC ±1% in 0.5% steps × g ±1% in 0.5% steps | 5×5 matrix; the center cell equals the headline DCF price |

See `references/wacc_erp_rates.md` for current risk-free rates, ERP tables, and sector WACC benchmarks.

---

## Step 3: Pull Data

Steps 3, 4, 5, and 7 are one script; run them together. Set the five inputs at the top.

```python
import numpy as np, pandas as pd, yfinance as yf

TICKER = "CRM"
PEERS  = ["MSFT", "ORCL", "NOW", "ADBE", "WDAY"]  # pick from references/relative_valuation.md; exclude the target
RF     = 0.0503   # Step 1 live value
ERP    = 0.0462   # current Damodaran monthly implied ERP
SECTOR_BETA = 1.28  # matching row in references/wacc_erp_rates.md

t = yf.Ticker(TICKER)
info, inc, cf, bs = t.info, t.income_stmt, t.cashflow, t.balance_sheet
qbs, rev_est = t.quarterly_balance_sheet, t.revenue_estimate

def row(df, *names):
    """First label that exists and has data. yfinance labels vary by company (GOOGL's D&A sits under
    'Depreciation Amortization Depletion' while 'Depreciation And Amortization' is mostly NaN)."""
    for n in names:
        if n in df.index and pd.notna(df.loc[n].iloc[0]):
            return df.loc[n].astype(float)
    return None

def latest(*names):
    for df in (qbs, bs):
        x = row(df, *names)
        if x is not None:
            return float(x.iloc[0])
    return 0.0

price = info.get("currentPrice") or info.get("regularMarketPrice")
# Statements are in financialCurrency, price and market cap in currency. fx converts the first to the second.
ccy, fin_ccy = info["currency"], info["financialCurrency"]
if ccy in ("GBp", "ZAc", "ILA"):   # quoted in 1/100 units, while Yahoo's marketCap and EPS are in whole units
    price, ccy = price / 100, {"GBp": "GBP", "ZAc": "ZAR", "ILA": "ILS"}[ccy]
fx = 1.0 if ccy == fin_ccy else float(yf.Ticker(f"{fin_ccy}{ccy}=X").history(period="5d")["Close"].iloc[-1])
mcap_fin = info["marketCap"] / fx

# sharesOutstanding covers one share class only (GOOGL: 5.9B of 12.3B), so prefer impliedSharesOutstanding.
dil, bas = row(inc, "Diluted Average Shares"), row(inc, "Basic Average Shares")
dilution = max(1.0, float(dil.iloc[0] / bas.iloc[0])) if dil is not None and bas is not None else 1.0
shares = (info.get("impliedSharesOutstanding") or info["sharesOutstanding"]) * dilution

cash        = info.get("totalCash") or 0            # cash + short-term investments
debt_all    = info.get("totalDebt") or 0            # includes lease liabilities
leases      = latest("Capital Lease Obligations")   # operating + finance
td          = latest("Total Debt")
debt_xl     = max(td - leases, 0) if td else debt_all   # 0 is valid: leases can be the only debt (LULU)
lt_invest   = latest("Investments And Advances")    # AAPL holds more here than in totalCash
minority    = latest("Minority Interest")
preferred   = latest("Preferred Stock Equity", "Preferred Stock")

peers = {}
for p in PEERS:
    i = yf.Ticker(p).info
    same = i.get("currency") == i.get("financialCurrency")  # else yfinance's EV mixes currencies (SAP showed EV/Revenue of 84x)
    peers[p] = {"pe_fwd": i.get("forwardPE"),
                "ev_rev": i.get("enterpriseToRevenue") if same else None,
                "ev_ebitda": i.get("enterpriseToEbitda") if same else None,
                "gross_margin": i.get("grossMargins"), "rev_growth": i.get("revenueGrowth")}
peers = pd.DataFrame(peers).T.astype(float)
med = peers.where(peers > 0).median()  # negative multiples carry no information
```

---

## Step 4: DCF Build

Methodology and industry-specific tweaks are in `references/dcf.md`.

```python
# 4a. Growth path. "0y" is the first unreported fiscal year, i.e. year 1 of the projection; "+1y" is year 2.
rev  = row(inc, "Total Revenue").dropna()           # newest first
cagr = (rev.iloc[0] / rev.iloc[-1]) ** (1 / (len(rev) - 1)) - 1
def est(k):
    v = rev_est["growth"].get(k) if "growth" in rev_est else None
    return float(v) if v is not None and pd.notna(v) else float(cagr)
y1, y2 = est("0y"), est("+1y")
# Yahoo can roll "0y" forward before it loads the new annual statements; a year of growth would then be skipped.
lfy = info.get("lastFiscalYearEnd")
if lfy and (pd.Timestamp(lfy, unit="s") - rev.index[0]).days > 45:
    print(f"WARNING: latest annual statement is {rev.index[0].date()}, but the last fiscal year ended {pd.Timestamp(lfy, unit='s').date()}")
G = 0.025
N = 5

# 4b. Ratios: 3-year medians
def ratio(x):
    return float((x / rev).dropna().iloc[:3].median()) if x is not None else 0.0
ebit_m  = ratio(row(inc, "Operating Income", "EBIT"))
da_m    = ratio(row(cf, "Depreciation And Amortization", "Depreciation Amortization Depletion"))
capex_m = ratio(row(cf, "Capital Expenditure").abs())
# Working capital scales with the change in revenue, not its level. Negative operating NWC
# (AAPL, WMT, SaaS deferred revenue) is set to 0 instead of being booked as a perpetual inflow.
wc, sti = row(bs, "Working Capital"), row(bs, "Cash Cash Equivalents And Short Term Investments")
std = row(bs, "Current Debt And Capital Lease Obligation", "Current Debt")
nwc_m = max(0.0, ratio(wc - sti + (std.fillna(0) if std is not None else 0))) if wc is not None and sti is not None else 0.0
eff = (row(inc, "Tax Provision") / row(inc, "Pretax Income")).iloc[:3].median()
tax = float(np.clip(eff, 0.15, 0.30)) if pd.notna(eff) else 0.21

# 4c. WACC
beta = info.get("beta")
beta = SECTOR_BETA if beta is None else (beta + SECTOR_BETA) / 2 if abs(beta - SECTOR_BETA) > 0.5 else beta
interest = row(inc, "Interest Expense")             # some filers stop reporting it
annual_debt = row(bs, "Total Debt")
kd = max(float(interest.iloc[0] / annual_debt.iloc[0]), RF + 0.004) if interest is not None and annual_debt is not None else RF + 0.011
ke = RF + beta * ERP
ev_w = mcap_fin / (mcap_fin + debt_all)
WACC = ev_w * ke + (1 - ev_w) * kd * (1 - tax)

# 4d. Value. One function serves the base case, the sensitivity grid, and the scenarios, so they reconcile.
elapsed = (pd.Timestamp.today() - rev.index[0]).days / 365.25   # since last reported fiscal year end
exit_mult = float(med["ev_ebitda"])

def dcf(wacc=None, g=None, d_growth=0.0, d_margin=0.0, use_exit=None):
    wacc, g = WACC if wacc is None else wacc, G if g is None else g
    use_exit = USE_EXIT if use_exit is None else use_exit
    path = np.r_[y1, np.linspace(y2, G + 0.01, N - 1)] + d_growth
    R, pv, table = float(rev.iloc[0]), 0.0, []
    for k, gr in enumerate(path, 1):
        prev, R = R, R * (1 + gr)
        ebit = R * (ebit_m + d_margin)
        f = ebit * (1 - tax) + R * (da_m - capex_m) - nwc_m * (R - prev)
        end = k - elapsed                            # years from today to this fiscal year end
        start = max(0.0, end - 1)
        if end > 0:                                  # skip the part of the year already elapsed
            pv += f * (end - start) / (1 + wacc) ** ((start + end) / 2)
        table.append((k, gr, R, ebit, f))
    gordon = f * (1 + g) / (wacc - g) * (1 + wacc) ** 0.5   # mid-year flows
    exit_  = (ebit + R * da_m) * exit_mult
    f_mid  = f * (1 + wacc) ** 0.5
    tv     = (gordon + exit_) / 2 if use_exit else gordon
    pv_tv  = tv / (1 + wacc) ** end
    ev     = pv + pv_tv
    equity = ev + cash + lt_invest - debt_xl - minority - preferred
    return {"price": equity / shares * fx, "ev": ev, "equity": equity, "tv_share": pv_tv / ev, "gordon": gordon,
            "exit": exit_, "exit_implied_g": (exit_ * wacc - f_mid) / (exit_ + f_mid), "table": table}

# Average in the exit multiple only when the perpetual growth it implies is plausible (at most ~4%, long-run nominal US GDP).
g_exit = dcf(use_exit=False)["exit_implied_g"]
USE_EXIT = bool(np.isfinite(g_exit) and g_exit <= 0.04)
base = dcf()

# 4e. Reconcile the model with the last reported year (SBC treated as a cost in both)
fcf, sbc = row(cf, "Free Cash Flow"), row(cf, "Stock Based Compensation")
model_y0 = rev.iloc[0] * (ebit_m * (1 - tax) + da_m - capex_m)
actual_y0 = fcf.iloc[0] - (sbc.iloc[0] if sbc is not None else 0) + (interest.iloc[0] * (1 - tax) if interest is not None else 0)
print(f"WACC {WACC:.2%} beta {beta:.2f} DCF {base['price']:.2f} TV share {base['tv_share']:.0%} "
      f"exit-implied g {g_exit:.1%} use_exit {USE_EXIT} FCFF y0 model {model_y0/1e9:.1f} vs reported {actual_y0/1e9:.1f}")
```

**Lease treatment.** US GAAP charges operating lease cost inside EBIT, so subtracting lease liabilities again would double count; `debt_xl` excludes them. Under IFRS, lease cost sits in D&A and interest, so use `debt_all` in the bridge for IFRS filers.

**Gates:** (a) if `WACC <= g` → stop, g too aggressive; (b) if `tv_share` is above 0.85 or below 0.45 → flag it and show both TV methods; (c) if `WACC` is far from the sector row in `references/wacc_erp_rates.md` → note why; (d) if modeled and reported year-0 FCFF differ by more than 25% → find the cause (margin trend, capex cycle, acquired-intangible amortization, one-off working capital) and adjust the ratio, because a 3-year median hides a trend; (e) if FCFF is negative in the final year → the DCF price is meaningless, so report it as not applicable and rely on EV/Revenue.

---

## Step 5: Relative Valuation

Select 4-6 peers. Peer map and adjustment rules in `references/relative_valuation.md`.

```python
# Match periods: forward P/E with forward EPS. Use info's TTM totals, since quarterly statement rows are often
# NaN for the latest quarter and a 4-quarter .sum() then silently covers three.
rel = {}
if (info.get("forwardEps") or 0) > 0:
    rel["P/E fwd"] = med["pe_fwd"] * info["forwardEps"]
net_debt_yf = debt_all - cash + minority    # yfinance's own EV definition, so it matches the peer multiples
rel["EV/Revenue"] = (med["ev_rev"] * info["totalRevenue"] - net_debt_yf) / shares * fx
if (info.get("ebitda") or 0) > 0:
    rel["EV/EBITDA"] = (med["ev_ebitda"] * info["ebitda"] - net_debt_yf) / shares * fx
price_rel = float(np.nanmedian(list(rel.values())))
print(peers.round(2), med.round(2), rel, price_rel, sep="\n")
```

Adjust peer median ±10-30% if target's growth or margin profile diverges materially. Always state the adjustment and reason. Rule of 40 anchor for SaaS in `references/relative_valuation.md`.

---

## Step 6: SOTP (multi-segment only)

Skip unless the 10-K reports 2+ operating segments with distinct economics. yfinance does NOT expose segment data — user must supply or parse from filings. Full methodology in `references/sotp.md`:
- Identify segments + pure-play peer for each
- Apply peer median EV/EBITDA (or EV/Rev for growth segments)
- Subtract unallocated corporate costs, capitalized: annual cost × the blended segment multiple (assume 1-2% of revenue a year if undisclosed, and flag it)
- Apply the same bridge as Step 4 (net debt, long-term investments, minority interest, preferred); divide by diluted shares

SOTP discount = (SOTP price − market price) / SOTP price. Flag if >20% (conglomerate discount).

---

## Step 7: Triangulate, Sensitivity, Scenarios

```python
sotp_price = None  # set from Step 6 when applicable
price_dcf = base["price"]
parts = [(price_dcf, 0.4 if sotp_price else 0.5), (price_rel, 0.3 if sotp_price else 0.5), (sotp_price or np.nan, 0.3)]
if base["table"][-1][-1] <= 0:              # negative final-year FCFF: gate (e)
    parts = parts[1:]
parts = [(v, w) for v, w in parts if np.isfinite(v)]
blended = sum(v * w for v, w in parts) / sum(w for _, w in parts)

steps = (-0.01, -0.005, 0, 0.005, 0.01)
sens = pd.DataFrame({f"g {G+dg:.1%}": {f"WACC {WACC+dw:.1%}": dcf(WACC + dw, G + dg)["price"] for dw in steps} for dg in steps})
scen = {"Bull": dcf(WACC - 0.01, 0.030, +0.03, +0.02)["price"], "Base": price_dcf,
        "Bear": dcf(WACC + 0.01, 0.015, -0.03, -0.02)["price"]}

# Reverse DCF: the uniform change in annual growth that makes the DCF equal the market price
# (ignore it when gate (e) fired or the result sits at a search bound)
lo, hi = -0.30, 0.60
for _ in range(50):
    mid = (lo + hi) / 2
    lo, hi = (mid, hi) if dcf(d_growth=mid)["price"] < price else (lo, mid)
print(f"blended {blended:.2f} vs price {price:.2f} ({blended/price-1:+.0%})", sens.round(1), scen, f"market-implied growth shift {mid:+.1%}/yr", sep="\n")
```

If DCF and relative values differ by more than about 40%, say so and explain the gap with the reverse DCF instead of presenting the blend as a precise answer.

If the blend is more than about 50% from the market price, recheck gate (d), the peer choice, and any statement warning before reporting it. If the gap survives, lead with what the market is pricing in (the reverse DCF) and call the result low confidence.

---

## Step 8: Respond to the User

Present the valuation in this order:

1. **Headline verdict** — one sentence with the blended fair value, the current price, the % upside or downside, and which method is most bullish or bearish.
2. **Snapshot** — sector, industry, market cap, current price, 3M / 12M price change, LTM revenue growth.
3. **Three-method summary** — 3-column table: method | implied price | weight | brief rationale.
4. **DCF build** — assumptions table (growth path, margins, WACC components with rate dates, terminal method) + FCFF projection table (`base["table"]`) + EV-to-equity bridge + the growth the market price implies.
5. **Peer comparison** — table of peers with P/E fwd, EV/Rev, EV/EBITDA, gross margin, rev growth; bottom row = median; flag target's premium/discount.
6. **SOTP** (if applicable) — segment table + adjustments + equity value.
7. **Sensitivity matrix** — WACC × g grid (5×5), base case highlighted.
8. **Scenarios** — Bull / Base / Bear table with levers + implied price.
9. **Key risks** — which assumptions move the answer most, and what could break the thesis.

### Error handling

| Missing / edge case | Action |
|---|---|
| yfinance returns `None` for beta | Use sector-default beta from `references/wacc_erp_rates.md` |
| Negative LTM EBITDA | Skip EV/EBITDA multiple; rely on EV/Revenue + DCF |
| Negative forward EPS | Skip the P/E multiple |
| Fewer than 3 years history | Use what's available; flag data confidence as "low" |
| Peer data fetch fails | Drop that peer from median; note in output |
| No segment data for SOTP | Skip Section 6; proceed with DCF + Relative only |

### Caveats to include
- TTM data lags real-time; peer multiples reflect market sentiment (can overshoot)
- DCF is garbage-in/garbage-out; sensitivity matters more than a point estimate
- yfinance data is unofficial; cross-check any decision with primary filings
- Not financial advice

---

## Reference Files

- `references/dcf.md` — DCF methodology + industry-specific guidance (software, retail, financials, healthcare, energy, manufacturing, CPG, telecom, REITs, streaming)
- `references/relative_valuation.md` — Peer selection, multiple adjustment rules, Rule of 40, peer sets by theme
- `references/sotp.md` — Sum-of-parts methodology, conglomerate discount detection, catalysts
- `references/wacc_erp_rates.md` — Risk-free rates, equity risk premiums, sector WACC benchmarks, sector-default betas
