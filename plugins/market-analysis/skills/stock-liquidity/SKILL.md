---
name: stock-liquidity
description: >
  Analyze how liquid a stock is using Yahoo Finance data (yfinance): bid-ask spreads,
  volume and dollar volume (ADTV), top-of-book and options depth, square-root market
  impact and slippage estimates, turnover ratio, and Amihud illiquidity, rolled into a
  liquidity grade. Use this skill whenever the user asks about liquidity or trading
  costs — how easily a position can be entered or exited, what a large order would do
  to the price, spread or execution-cost estimates, order book depth, volume patterns,
  or liquidity comparisons — especially for small caps, penny stocks, and thinly
  traded names.
---

# Stock Liquidity Analysis Skill

If your host has not already executed the shell probes below (for example, in Codex), run the commands inside the `!` wrappers with its shell tool before choosing a setup path. Use the actual output; if shell access is unavailable, report that limitation.

Analyzes stock liquidity across multiple dimensions — bid-ask spreads, volume patterns, order book depth, estimated market impact, and turnover ratios — using data from Yahoo Finance via [yfinance](https://github.com/ranaroussi/yfinance).

**Important**: This is for research and educational purposes only. Not financial advice. yfinance is not affiliated with Yahoo, Inc.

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

Classify the user's request and jump to the matching section. All sub-skills except D use the `liquidity()` function in A1. If the user asks for a general liquidity assessment without specifying a particular metric, run **Sub-Skill A** (Liquidity Dashboard) which computes all key metrics together.

| User Request | Route To | Examples |
|---|---|---|
| General liquidity check, "how liquid is X" | **Sub-Skill A: Liquidity Dashboard** | "how liquid is AAPL", "liquidity analysis for TSLA", "is this stock liquid enough" |
| Bid-ask spread, trading costs, effective spread | **Sub-Skill B: Spread Analysis** | "bid-ask spread for AMD", "what's the spread on NVDA options", "trading cost estimate" |
| Volume, ADTV, dollar volume, volume profile | **Sub-Skill C: Volume Analysis** | "volume analysis MSFT", "average daily volume", "volume profile for SPY" |
| Order book depth, market depth, level 2 | **Sub-Skill D: Order Book Depth** | "order book depth for AAPL", "market depth", "show me the book" |
| Market impact, slippage, execution cost for large orders | **Sub-Skill E: Market Impact** | "how much would 50k shares move the price", "slippage estimate", "market impact of $1M order" |
| Turnover ratio, trading activity relative to float | **Sub-Skill F: Turnover Ratio** | "turnover ratio for GME", "float turnover", "how actively traded is this" |
| Compare liquidity across multiple stocks | **Sub-Skill A** (multi-ticker mode) | "compare liquidity AAPL vs TSLA", "which is more liquid AMD or INTC" |

### Defaults

| Parameter | Default |
|---|---|
| Lookback period | `3mo` (3 months) |
| Data interval | `1d` (daily) |
| Market impact model | Square-root model |
| Intraday interval (when needed) | `5m` |

---

## Sub-Skill A: Liquidity Dashboard

**Goal**: A liquidity snapshot for one or more tickers.

### A1: Fetch data and compute all metrics

```python
import yfinance as yf
import pandas as pd
import numpy as np

def liquidity(symbol, period="3mo", order_shares=None, order_dollars=None):
    t = yf.Ticker(symbol)
    hist = t.history(period=period)
    if hist.empty:
        return {"ticker": symbol, "error": "no price data"}
    info = t.info
    price = info.get("currentPrice") or info.get("regularMarketPrice") or hist["Close"].iloc[-1]
    state = info.get("marketState")
    is_open = state == "REGULAR"

    # Completed sessions only: today's bar is partial while the market is open.
    today = pd.Timestamp.now(tz=hist.index.tz).normalize()
    done = hist[hist.index < today] if is_open else hist
    vol, close = done["Volume"], done["Close"]
    dollar_vol, ret = vol * close, close.pct_change()
    adv, sigma = vol.mean(), ret.std()

    out = {"ticker": symbol, "price": round(price, 4), "market_state": state,
           "last_session": str(done.index[-1].date()), "sessions": len(done)}

    # Spread: outside regular hours Yahoo's bid/ask are leftovers, so skip them.
    bid, ask = info.get("bid"), info.get("ask")
    out["tick_floor_bps"] = round((0.01 if price >= 1 else 0.0001) / price * 1e4, 2)
    if is_open and bid and ask and ask >= bid:
        mid = (bid + ask) / 2
        out.update(bid=bid, ask=ask, spread=round(ask - bid, 4), spread_bps=round((ask - bid) / mid * 1e4, 2))
    else:
        out["spread_bps"] = None

    # Volume
    slope = np.polyfit(np.arange(len(vol)), vol, 1)[0] if len(vol) > 1 else 0
    out.update(
        adv_shares=int(adv), median_volume=int(vol.median()), adv_dollars=round(dollar_vol.mean()),
        volume_cv=round(vol.std() / adv, 2), zero_volume_days=int((vol == 0).sum()),
        rvol_last_session=round(vol.iloc[-1] / vol.iloc[:-1].mean(), 2),
        volume_trend_pct=round(slope * len(vol) / adv * 100, 1),
        volume_by_weekday=vol.groupby(vol.index.day_name()).mean().round().to_dict(),
        top_volume_days={str(d.date()): int(v) for d, v in vol.nlargest(5).items()})

    # Amihud (2002): mean of |return| / dollar volume, scaled by 1e9
    out["amihud_x1e9"] = round((ret.abs() / dollar_vol).replace(np.inf, np.nan).mean() * 1e9, 4)
    out["daily_vol_pct"] = round(sigma * 100, 2)

    # Turnover
    shares, flt = info.get("sharesOutstanding"), info.get("floatShares")
    out.update(shares_outstanding=shares, float_shares=flt)
    if shares:
        out["annual_turnover_pct"] = round(adv / shares * 252 * 100, 1)
    # Yahoo's float is wrong for some multi-class companies (GOOGL, BRK-B): skip impossible values.
    if flt and (not shares or 0.02 * shares < flt <= shares):
        out["annual_float_turnover_pct"] = round(adv / flt * 252 * 100, 1)
        out["days_to_trade_float"] = round(flt / adv, 1)

    # Square-root impact: sigma * sqrt(Q / ADV)
    q = order_shares or (order_dollars / price if order_dollars else adv * 0.01)
    bps = sigma * np.sqrt(q / adv) * 1e4
    out["order"] = {"shares": int(q), "dollars": round(q * price), "pct_adv": round(q / adv * 100, 2),
                    "impact_bps": round(bps, 1), "impact_dollars": round(bps / 1e4 * q * price)}
    out["impact_curve_bps"] = {f"{f:.1%} ADV": round(sigma * np.sqrt(f) * 1e4, 1)
                               for f in (.001, .005, .01, .02, .05, .10, .20, .50)}
    return out
```

When `spread_bps` is `None`, say the market is closed and the spread cannot be measured now; suggest rerunning during regular hours. `tick_floor_bps` is the smallest spread the tick size allows, so it is a lower bound, not an estimate. (On Saturday 2026-12-26 the raw Yahoo quote implied a 159 bps spread for AAPL.)

If the last session was an early close (day after Thanksgiving, July 3, December 24), a low RVOL reflects the short day.

### A2: Interpret and present

Present as a summary card.

**Liquidity grade** (rough thresholds for US equities):

| Grade | Avg Dollar Volume | Spread (%) | Amihud (×10⁹) |
|---|---|---|---|
| Very High | > $500M/day | < 0.03% | < 0.03 |
| High | $50M–$500M/day | 0.03–0.10% | 0.03–0.3 |
| Moderate | $5M–$50M/day | 0.10–0.50% | 0.3–3 |
| Low | $500K–$5M/day | 0.50–2.00% | 3–30 |
| Very Low | < $500K/day | > 2.00% | > 30 |

When the metrics disagree, give the lower grade and name the metric behind it: a cheap, volatile stock can trade large dollar volume and still be costly to trade.

When comparing multiple tickers, show a side-by-side table and highlight which is more liquid and why.

---

## Sub-Skill B: Spread Analysis

Report from `liquidity()`: the spread in dollars and basis points, and how it compares with the tick floor (a spread at the floor is limited by the tick, not by liquidity).

For derivatives liquidity, add near-the-money option spreads from `options_spread()` in `references/liquidity_reference.md`. Option quotes are also stale or zero when the market is closed.

---

## Sub-Skill C: Volume Analysis

Report from `liquidity()`:
- Average daily volume (shares and dollars), with the median for comparison
- Relative volume (RVOL) of the last completed session. Above 1.5 is elevated; below 0.5 is unusually quiet. While the market is open, today's volume so far (`info["volume"]`) is not comparable with full days; label it partial
- Volume trend over the period
- Weekday pattern, only if it survives removing quarterly expiration and index-rebalance days, which fall on Fridays
- Top 5 volume days, with the cause (earnings, news, rebalancing) where you can establish it

---

## Sub-Skill D: Order Book Depth

Yahoo Finance has no Level 2 data. Say so up front, then use `depth_proxy()` in `references/liquidity_reference.md`, which returns:

1. **Top of book** (market hours only): bid, ask, and sizes. Yahoo's size units are inconsistent across tickers (some look like shares, others like round lots), so do not convert them to dollars
2. **Intraday volume shape**: percent of daily volume by half hour, over the last 5 days
3. **Options open interest and volume** at the nearest expiration, as a derivatives proxy

For real depth, point the user to a direct feed (e.g., NYSE OpenBook, Nasdaq TotalView) or their broker's Level 2 view.

---

## Sub-Skill E: Market Impact

**Goal**: Estimate how far an order would move the price.

Call `liquidity(symbol, order_shares=...)` or `order_dollars=...`. The model is **impact = σ × √(Q / V)**: σ is daily volatility, Q the order in shares, V average daily volume. The empirical prefactor is around 1, so treat the result as an order of magnitude.

Show:
- The estimate for the user's order, in basis points and dollars, plus half the spread when it is available
- The impact curve
- Order size as a percent of ADV, which is how to judge "large". Basis points alone mislead: a 1% of ADV order in a stock with 5% daily volatility already shows 50 bps

| Order size | Reading |
|---|---|
| < 1% of ADV | Routine |
| 1–5% | Worth working through the day |
| 5–20% | Large; split it over the day or several days |
| > 20% | Multi-day trade; the model is least reliable here |

Splitting an order limits how much of each day's volume it takes, but adds the risk of the price moving meanwhile. The square-root law does not say that impact falls with the square root of the number of days.

---

## Sub-Skill F: Turnover Ratio

Report from `liquidity()`: annualized turnover against shares outstanding and float, and days to trade the float (trading days at average volume). Prefer the float figure. If it is missing, Yahoo's `floatShares` was absent or implausible; use the shares-outstanding figure and say so.

| Annualized float turnover | Interpretation |
|---|---|
| > 500% | Extremely active — likely speculative or momentum-driven |
| 100–500% | Actively traded |
| 30–100% | Moderate; many mega caps sit here |
| < 30% | Low — closely held, or neglected |

Low turnover is not the same as illiquid: AAPL turns over about 76% of its float a year with $15B of daily volume (2026-12-26).

---

## Step 3: Respond to the User

After running the appropriate sub-skill:

### Always include

- The **lookback period** used for historical metrics
- The **data timestamp** — spreads and quotes are snapshots, not real-time
- Any tickers that returned **empty data** (invalid symbol, delisted, etc.)

### Always caveat

- Quotes are snapshots and can be delayed (`info["exchangeDataDelayedBy"]` gives the minutes); outside regular hours there is no usable spread
- Full order book (Level 2) data is **not available** through Yahoo Finance
- Market impact estimates are **models, not guarantees** — actual execution costs depend on strategy, timing, and market conditions
- Liquidity can **change rapidly** — a stock that's liquid today may not be tomorrow (especially around events, halts, or during extended hours)

### Practical guidance (mention when relevant)

- **Small/micro-cap warning**: Stocks with < $1M daily dollar volume require careful execution
- **Round-trip cost**: buying at the ask and selling at the bid costs the full spread once (half on each side), plus impact on both sides

Present liquidity data and let the user make their own decisions; don't recommend specific trades.

---

## Reference Files

- `references/liquidity_reference.md` — `options_spread()` and `depth_proxy()` code, rolling Amihud, total-cost formula, and edge cases (ADRs, ETFs, sub-$1 stocks)
