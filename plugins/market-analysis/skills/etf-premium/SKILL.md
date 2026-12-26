---
name: etf-premium
description: >
  Calculate an ETF's premium or discount to NAV from Yahoo Finance data (yfinance),
  compare or screen ETFs by premium, explain why a gap exists, and decompose a sudden
  ETF move into NAV-driven vs structural components (dealer gamma exposure, blocked AP
  arbitrage, sentiment). Use this skill whenever the user asks whether an ETF trades
  above or below NAV, compares ETF premiums or discounts, screens for the biggest
  ones, asks about ETF arbitrage or premium convergence, or wants to know why an ETF
  jumped or diverged from its holdings — including gamma squeezes, dealer gamma
  exposure (GEX), and blocked creation/redemption. Especially relevant for leveraged,
  inverse, international, bond, commodity, and crypto ETFs (IBIT, BITO, HYG, KWEB).
---

# ETF Premium/Discount Analysis Skill

If your host has not already executed the shell probes below (for example, in Codex), run the commands inside the `!` wrappers with its shell tool before choosing a setup path. Use the actual output; if shell access is unavailable, report that limitation.

Calculates the premium or discount of an ETF's market price relative to its Net Asset Value (NAV) using data from Yahoo Finance via [yfinance](https://github.com/ranaroussi/yfinance).

**The main trap is timing.** `navPrice` is struck once a day, so dividing a live (or early-close) price by it mostly measures the market's move since the NAV was struck, not a premium. On the 2026-12-24 half day, IBIT's 1 pm close against its later NAV showed a 2.7% "premium"; matched intraday bars showed about zero. The function in A1 handles this; use it for every sub-skill.

**Important**: For research and educational purposes only. Not financial advice. yfinance is not affiliated with Yahoo, Inc.

---

## Step 1: Ensure Dependencies Are Available

**Current environment status:**

```
!`python3 -c "exec('try:\n import yfinance, pandas, numpy\n print(f\'yfinance={yfinance.__version__} pandas={pandas.__version__} numpy={numpy.__version__}\')\nexcept Exception:\n print(\'DEPS_MISSING\')')"`
```

If `DEPS_MISSING`, install required packages:

```python
import subprocess, sys
subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", "yfinance", "pandas", "numpy"])
```

If pip refuses with `externally-managed-environment` (Homebrew and most Linux system Pythons), create a virtual environment with `python3 -m venv`, install there, and run the scripts with its Python.

If already installed, skip and proceed.

---

## Step 2: Route to the Correct Sub-Skill

Classify the user's request and jump to the matching section. If the user asks a general question about an ETF's premium or discount without specifying a particular analysis type, default to **Sub-Skill A** (Single ETF Snapshot).

| User Request | Route To | Examples |
|---|---|---|
| Single ETF premium/discount | **Sub-Skill A: Single ETF Snapshot** | "is SPY at a premium?", "AGG premium to NAV", "BITO premium" |
| Compare multiple ETFs | **Sub-Skill B: Multi-ETF Comparison** | "compare bond ETF discounts", "which has bigger premium IBIT or BITO", "rank these ETFs by premium" |
| Screener / find extreme premiums | **Sub-Skill C: Premium Screener** | "which ETFs have biggest discount", "find ETFs trading below NAV", "premium screener" |
| Deep analysis with context | **Sub-Skill D: Premium Deep Dive** | "why is HYG at a discount", "is ARKK premium normal", "ETF premium analysis with context" |
| Sudden premium surge / gamma squeeze | **Sub-Skill E: Premium Surge Decomposition** | "why did KWEB jump 13% today", "is this ETF rally driven by gamma", "decompose today's ETF move", "dealer GEX for SOXL", "how long until the premium converges" |

### Defaults

| Parameter | Default |
|---|---|
| NAV source | Intraday indicative NAV (`^<TICKER>-IV`) when Yahoo has it, else `navPrice` paired with the close it belongs to |
| Price field | Price from the same time as the NAV (see A1) |
| Screener universe | Common ETF list by category (see Sub-Skill C) |

---

## Sub-Skill A: Single ETF Snapshot

**Goal**: Show the current premium/discount for one ETF with context about what's normal, plus a peer comparison to show how it stacks up against similar ETFs.

### A1: Fetch and compute

```python
import yfinance as yf
import pandas as pd

# Keys are Yahoo `category` strings and have to match exactly (checked 2026-12-26).
CATEGORY_PEERS = {
    "Digital Assets": ["IBIT", "FBTC", "ARKB", "GBTC", "BITO", "ETHA"],  # BITO = futures, ETHA = ether
    "Intermediate Core Bond": ["AGG", "BND", "SCHZ"],
    "High Yield Bond": ["HYG", "JNK", "USHY"],
    "Long Government": ["TLT", "VGLT", "SPTL"],
    "Emerging Markets Bond": ["EMB", "VWOB", "PCY"],
    "Large Growth": ["QQQ", "VUG", "IWF", "SCHG"],
    "Large Blend": ["SPY", "VOO", "IVV", "VTI"],
    "Commodities Focused": ["GLD", "IAU", "SLV"],
    "Commodities Broad Basket": ["DBC", "PDBC", "GSG"],
    "Greater China Region": ["KWEB", "FXI", "MCHI"],
    "Trading--Leveraged Equity": ["TQQQ", "UPRO", "SOXL", "JNUG"],
    "Trading--Inverse Equity": ["SQQQ", "SPXU", "SOXS", "JDST"],
    "Derivative Income": ["JEPI", "JEPQ", "QYLD"],
    "Large Value": ["SCHD", "VYM", "HDV"],
}

def _bars(symbol):
    try:
        h = yf.Ticker(symbol).history(period="5d", interval="5m", auto_adjust=False)
        return h["Close"].dropna() if not h.empty else pd.Series(dtype=float)
    except Exception:
        return pd.Series(dtype=float)

def etf_premium(symbol, use_inav=True):
    info = yf.Ticker(symbol).info
    if info.get("quoteType") != "ETF":
        return {"ticker": symbol, "error": f"not an ETF (quoteType={info.get('quoteType')})"}
    price, nav = info.get("regularMarketPrice"), info.get("navPrice")
    prev = info.get("regularMarketPreviousClose") or info.get("previousClose")
    state, ts = info.get("marketState"), info.get("regularMarketTime")
    out = {"ticker": symbol, "name": info.get("longName"), "category": info.get("category"),
           "price": price, "nav": nav, "previous_close": prev, "market_state": state,
           "price_time": str(pd.Timestamp(ts, unit="s", tz="America/New_York")) if ts else None,
           "total_assets": info.get("totalAssets"), "avg_volume": info.get("averageVolume"),
           "expense_ratio_pct": info.get("netExpenseRatio"),  # already percent: 0.25 = 0.25%
           "yield_decimal": info.get("yield")}                # decimal: 0.061 = 6.1%

    # 1) Official NAV against the close it belongs to. Yahoo gives no NAV date, so infer it.
    if price and prev and nav and nav > 0:
        vs_last, vs_prev = (price / nav - 1) * 100, (prev / nav - 1) * 100
        use_prev = state == "REGULAR" or abs(vs_prev) < abs(vs_last)
        out.update(premium_vs_last_pct=round(vs_last, 3), premium_vs_prev_close_pct=round(vs_prev, 3),
                   nav_matched_to="previous close" if use_prev else "last price",
                   premium_pct=round(vs_prev if use_prev else vs_last, 3), method="official NAV")

    # 2) Indicative NAV: price and NAV from the same 5-minute bars, latest session.
    if use_inav:
        j = pd.concat([_bars(symbol).rename("px"), _bars(f"^{symbol}-IV").rename("iv")],
                      axis=1, sort=True).dropna()
        if len(j):
            j = j[j.index.date == j.index[-1].date()]
            prem = (j["px"] / j["iv"] - 1) * 100
            if len(prem) >= 5:
                out.update(premium_pct=round(prem.median(), 3), method="indicative NAV, session median",
                           inav_range_pct=[round(prem.quantile(q), 3) for q in (.1, .9)],
                           inav_bars=len(prem), inav_last_bar=str(j.index[-1]))

    # 3) Yahoo's quote is only usable while the market is open.
    bid, ask = info.get("bid"), info.get("ask")
    if state == "REGULAR" and bid and ask and ask >= bid:
        out["spread_pct"] = round((ask - bid) / ((ask + bid) / 2) * 100, 4)
    if "premium_pct" not in out:
        out["error"] = "NAV unavailable"
    return out
```

How to read the output:

- `premium_pct` is the headline; state `method`. The two `premium_vs_*` fields differ by the day's return. When there is no indicative NAV and `nav_matched_to` is a guess, show both. With a day move under about 0.3% the match is ambiguous, but it also matters little. If both figures are large with opposite signs (IBIT above: +2.7% and -2.5%), the NAV was struck at another time than either close; report the premium as not measurable from this data.
- While the market is open, the official-NAV figure describes yesterday's close, not now. `premium_vs_last_pct` then is not a premium; do not report it as one.
- `^<TICKER>-IV` exists for many ETFs (SPY, VOO, IBIT, HYG, TLT, AGG, KWEB, GLD, EEM, SOXL) but not all (QQQ, SCHD, JEPI and USO had none on 2026-12-26). It prints about every 15 minutes, so single bars are noisy; that is why the median is used. Differences inside `inav_range_pct` are not meaningful. For ETFs whose holdings trade in another time zone, it uses stale home-market prices, as the official NAV does.
- Outside regular hours the function omits the spread, because Yahoo's bid/ask are leftovers (on Saturday 2026-12-26 IBIT showed 36.71 x 36.73 against a 28.10 close).

### A2: Fetch peer comparison

Use the target's `category` to select `CATEGORY_PEERS`, remove the target, and run `etf_premium` for each peer. If the category is not in the table, pick 2-4 ETFs with the same exposure. Compare only rows with the same `method`, and report how many peers were requested and returned.

Present the peers as a small table after the main snapshot, and say whether the premium is unique to this ETF or shared across the category.

### A3: Interpret the result

Use this framework to explain whether the premium/discount is meaningful:

| Premium/Discount | Interpretation |
|---|---|
| Within +/- 0.05% | Essentially at NAV — normal for large, liquid ETFs |
| +/- 0.05% to 0.25% | Minor deviation — common and usually not actionable |
| +/- 0.25% to 1.0% | Notable — worth mentioning. Check bid-ask spread and category |
| +/- 1.0% to 3.0% | Significant — common for less liquid, international, or specialty ETFs |
| Beyond +/- 3.0% | Large — may indicate stress, illiquidity, or structural issues |

**Context by category** (typical ranges are in `references/etf_premium_reference.md`):
- **US large-cap equity**: beyond 0.10% is unusual; suspect a timing mismatch first
- **Bond ETFs**: NAV is usually marked at bid prices, so a small steady premium is normal in calm markets; discounts appear in stress
- **International/EM**: the NAV uses home-market closes, so the gap is mostly news since then
- **Leveraged/inverse**: daily reset affects long-run returns, not the premium. A gap over about 0.3% is usually timing, magnified by the leverage
- **Spot crypto**: the asset trades around the clock while the ETF does not, so timing dominates
- **Gold/silver**: NAV can be struck at the London benchmark rather than the 4 pm ET close, which produces a gap from intraday metal moves
- **Futures-based commodity**: roll cost (contango) lowers NAV and price together; it does not create a discount

Also compare the premium/discount to the **bid-ask spread**: if the premium is smaller than the spread, it's noise, not signal. If the market is closed, say the spread could not be checked.

---

## Sub-Skill B: Multi-ETF Comparison

**Goal**: Compare premium/discount across multiple ETFs side by side.

### B1: Fetch and rank

```python
def compare_etf_premiums(symbols, use_inav=True):
    rows = []
    for sym in symbols:
        try:
            rows.append(etf_premium(sym, use_inav))
        except Exception as e:
            rows.append({"ticker": sym, "error": str(e)})
    df = pd.DataFrame(rows)
    return df.sort_values("premium_pct") if "premium_pct" in df else df
```

### B2: Present as a ranked table

Sort by premium/discount (most discounted first). Highlight:
- Which ETFs are at the deepest discount
- Which are at the highest premium
- Whether the premium/discount exceeds the bid-ask spread (if it doesn't, it's market microstructure noise)

---

## Sub-Skill C: Premium Screener

**Goal**: Scan a universe of common ETFs to find those with the largest premiums or discounts.

### C1: Define the universe and scan

Use the category-organized universe in `references/etf_premium_reference.md`, or the user's own list. Run `compare_etf_premiums(universe, use_inav=False)` first (one request per ETF), then rerun the extremes with `use_inav=True`: most large gaps in the first pass are timing artifacts and disappear. Preserve category labels, filter by the requested absolute premium threshold, and sort from deepest discount to highest premium. Keep failed or missing-NAV counts visible instead of silently treating them as zero.

### C2: Present the results

Show a ranked table sorted by premium (most discounted first). Group by category if the list is long. Call out:
- **Top 5 deepest discounts** and **top 5 highest premiums**, with the `method` behind each
- **Category patterns** — are all bond ETFs at a discount? Are all crypto ETFs at a premium?

Warn that large universes may take 1-2 minutes.

---

## Sub-Skill D: Premium Deep Dive

**Goal**: Combine premium/discount data with additional context to help the user understand *why* the premium exists and whether it's likely to persist.

### D1: Gather comprehensive data

Run the Sub-Skill A snapshot, then pull three months of daily history and add:

- Annualized volatility: `std(daily returns) * sqrt(252)`
- Average daily dollar volume: `mean(close * volume)`
- Percentage distance from the three-month closing high
- AUM, expense ratio, yield, YTD return, and three-year beta
- Bid-ask spread percentage (market hours only) and whether the absolute premium exceeds that spread

Keep unavailable fields as `null` rather than inventing values. Timestamp price and NAV inputs so users can judge whether the comparison is synchronized.

### D2: Explain the *why*

First rule out a timing mismatch (see A1). Then explain what remains using this framework:

**Common causes of premiums:**
- **Demand surge** — more buyers than authorized participants can create shares (common for new/hot ETFs like crypto)
- **Time-zone mismatch** — international ETF trading when underlying markets are closed; price reflects anticipated moves
- **Creation mechanism bottleneck** — when authorized participants face constraints on creating new shares
- **Sentiment premium** — retail demand pushes price above fair value during hype cycles

**Common causes of discounts:**
- **Liquidity stress** — during sell-offs, bond and credit ETFs often trade at discounts because underlying bonds are harder to price/trade than the ETF itself
- **Redemption pressure** — heavy outflows but slow authorized participant response
- **Stale NAV** — the official NAV may not reflect after-hours news or events

**Is the premium likely to persist?**
- For liquid US equity ETFs: No — arbitrage corrects deviations within minutes
- For bond ETFs during stress: Discounts can persist for days or weeks
- For spot crypto ETFs: No — US funds have been allowed in-kind creation/redemption since July 2025, which tightened the arbitrage; a multi-percent gap is usually timing
- For international ETFs: Resets daily as underlying markets open

---

## Sub-Skill E: Premium Surge Decomposition (Gamma Squeeze Analysis)

**Goal**: When an ETF has just experienced a dramatic intraday move that diverges from its underlying holdings, decompose the move into (1) a fundamental NAV-driven component and (2) an "excess premium" driven by structural forces — most commonly options dealer gamma hedging, AP arbitrage breakdowns, or sentiment surges. Then assess how long the premium will likely take to converge.

This sub-skill is appropriate when the user reports or asks about:
- An ETF moving 5%+ in a single session
- A divergence between the ETF and its named underlyings (e.g., "MSTR jumped 13% but BTC only rose 3%")
- A suspected gamma squeeze in an ETF or single name
- Whether dealer hedging is amplifying a move

Read `references/gamma_squeeze_reference.md` for the GEX code, dealer-positioning conventions, and convergence mechanics before running E2.

### E1: Decompose today's move into NAV-driven vs excess premium

The static `navPrice` field gives only the most recent end-of-day NAV. If `^<TICKER>-IV` has bars, take the NAV return directly from it: last bar of the session over last bar of the previous session, compared with the ETF's return over the same bars. Otherwise estimate it from holdings weights and same-session holding returns, normalized by the covered weight:

```text
NAV proxy return = sum(weight_i x return_i) / covered weight
Excess premium return = ETF return - NAV proxy return
```

Report holdings coverage and the per-holding returns used. `funds_data.top_holdings` lists only the top 10 (69% of SMH on 2026-12-26), so prefer issuer-published holdings or user-supplied weights when coverage is low. For leveraged and inverse ETFs, whose holdings are swaps, use the index return times the leverage factor.

**Caveat**: For international ETFs whose underlyings trade in a closed session (e.g., Asian holdings during US hours), the holdings' US-listed proxies (ADRs) or futures must be used. If neither is available, flag this to the user — the NAV proxy will be stale.

### E2: Compute dealer gamma exposure (GEX) from the options chain

GEX approximates dealer hedging per 1% underlying move. Run `gex()` from `references/gamma_squeeze_reference.md`. It returns call GEX, put GEX, net GEX (SqueezeMetrics-style), gross GEX, the call/put OI ratio, median near-ATM IV, and the largest strike/expiry concentrations.

Public open interest does not show who is long, so the sign is an assumption. Report which one you use:

- **Net GEX (calls minus puts)** assumes dealers are long the calls and short the puts customers trade, the usual index pattern. Negative means dealers buy rallies and sell dips, which amplifies moves; positive means they dampen them.
- **Gross GEX** assumes customers bought everything and dealers are short all of it. It is the relevant case when the rally is driven by call buying, and an upper bound.

These conflict in a call-driven squeeze: heavy call OI makes net GEX *positive*, which looks stabilizing, although dealers short those calls would be chasing the move. So do not cite positive net GEX as evidence against a squeeze, or expect it to be negative in one. Say that the direction depends on the positioning assumption, and lean on the other evidence:

- **Concentration in one near-dated, near-the-money strike** makes the hedging flow large and fragile. It ends when the strike expires or spot moves away. Deep in-the-money calls carry little gamma even with large OI.
- **ATM IV well above its own recent level** means the market is pricing continued large moves.
- **Call/put OI ratio > 2.5** is call-heavy positioning, consistent with a call-driven squeeze.

### E3: Compare structural buying pressure to actual volume

Estimate the upper-bound dealer share with:

```text
Implied dealer-driven dollars = gross GEX per 1% move x abs(ETF return in percentage points)
Dealer share of volume = implied dealer-driven dollars / (close x volume)
```

This is a rough estimate — it assumes every contract's full gamma was hedged in a single direction during the move. Real hedging is incremental, and not all dealers hedge identically. Treat as an upper-bound heuristic, not a precise figure. Always present it alongside the assumptions.

### E4: Assess premium convergence timeline

Convergence plays out on three time scales (details in the Convergence Timeline section of `references/gamma_squeeze_reference.md`):

| Time scale | Mechanism | What to check |
|---|---|---|
| **Hours** | AP creation/redemption arbitrage | Is the underlying market open? Are creation units restricted? Is the spread between bid/ask widening (suggests AP stepping back)? |
| **Days** | Options expiration / gamma decay | When does the dominant strike's expiration land? Is OI rolling forward or being closed? Is IV starting to compress? |
| **Weeks** | Net flow normalization | Is the ETF receiving large daily inflows (signals demand outpacing creation capacity)? Is short interest building (potential additional squeeze fuel)? |

For the hours view, record whether the underlying market is open and whether creation/redemption is constrained. For the days view, calculate days to the largest gamma concentration's expiry and check whether IV and OI are decaying or rolling. For the weeks view, use issuer flow/creation data where available; AUM alone is only a rough proxy.

### E5: Present the decomposition

Format the answer in this order:

1. **Headline number**: today's ETF move, NAV-proxy move, and the excess premium (in pp).
2. **Decomposition table**:

   | Component | Contribution |
   |---|---|
   | NAV-driven (holdings × weights) | +X.X% |
   | Excess premium (residual) | +Y.Y% |
   | Total ETF move | +Z.Z% |

3. **Dealer hedging quantification**:
   - Net and gross GEX, with the positioning assumption behind each
   - Implied dealer $ buying for the day vs actual $ volume
   - Estimated dealer share of buying pressure
4. **Risk indicators**: ATM IV, call/put OI ratio, top-3 strike/expiration concentrations.
5. **Convergence outlook**: list each of the hours/days/weeks mechanisms with the current state of each.
6. **Caveats**: the GEX estimate assumes uniform dealer positioning; the NAV proxy is stale during overnight sessions; this is *not* a forecast of future price.

---

## Step 3: Respond to the User

### Always include
- The **ETF name and ticker**
- **Market price** and **NAV** with the calculation shown, the time of each, and the `method`
- **Premium/discount percentage** clearly labeled
- **Context**: is this deviation normal for this ETF category?

### Always caveat
- NAV data from Yahoo Finance reflects the **most recent official NAV** (typically end of prior trading day) — it is not real-time
- Quotes can be delayed; `info["exchangeDataDelayedBy"]` gives the minutes
- Premium/discount can change rapidly during market hours — this is a snapshot, not a live feed
- Small premiums/discounts (< bid-ask spread) are **market microstructure noise**, not real mispricing
- Don't recommend buying or selling on premium/discount alone — present the data and let the user decide

### Formatting
- Use markdown tables for multi-ETF comparisons
- Show the formula: `Premium/Discount = (Market Price - NAV) / NAV x 100`
- Bold the headline figure in text: "trading at a **0.45% discount**" or "at a **1.2% premium**"
- Round percentages to 2-4 decimal places depending on magnitude

---

## Reference Files

- `references/etf_premium_reference.md` — Typical ranges by category, ETF universe for screening, field units, creation/redemption mechanics, and historical premium sources
- `references/gamma_squeeze_reference.md` — GEX code and conventions, convergence timeline, and squeeze-vs-rally indicators. Read before Sub-Skill E.
