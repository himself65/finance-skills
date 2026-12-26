# ETF Gamma Squeeze & Premium Surge Reference

Supports **Sub-Skill E** in `SKILL.md`. Contents: 1. premium decomposition · 2. GEX code and conventions · 3. convergence timeline · 4. squeeze vs rally indicators · 5. caveats

---

## 1. Premium Decomposition Framework

When an ETF moves much more than its underlying basket in a single session, the move can be decomposed into two parts:

```
ETF return = NAV-driven return + Excess premium return
```

Where:

- **NAV-driven return** = weighted return of the ETF's holdings, computed from observable underlying prices
- **Excess premium return** = the residual; reflects supply/demand imbalance unmet by AP arbitrage

### Why the residual exists

The AP arbitrage mechanism keeps ETF price ≈ NAV under normal conditions. The residual appears when arbitrage is impeded:

| Source of residual | Mechanism | Typical signature |
|---|---|---|
| Underlying market closed | APs cannot transact in basket securities | International ETFs during US-only hours |
| Options dealer gamma hedging | Dealers short gamma have to buy on rallies | Heavy call OI, IV spike, single strike concentration |
| Creation unit cap reached | Issuer limits new share creation | Futures-based or quota-limited funds in a surge |
| Sentiment/retail flow surge | Buying pressure outpaces AP capacity | Thematic / meme ETFs in news cycles |
| Underlying basket illiquid | APs cannot price/source basket reliably | EM bond, credit, frontier market ETFs |

### How to estimate NAV return when end-of-day NAV isn't published yet

`yfinance` only exposes the most recent end-of-day `navPrice`. For an intraday or just-closed-day decomposition, estimate NAV change from the holdings:

```
NAV_return ≈ Σ (weight_i × return_i) / Σ weight_i
```

Try the indicative NAV symbol `^<TICKER>-IV` first; it avoids holdings weights entirely. Otherwise, sources of weights:

1. `yf.Ticker(...).funds_data.top_holdings` — top 10 only
2. ETF issuer holdings page (iShares, SPDR, Invesco) — most authoritative
3. User-supplied weights — for niche or international ETFs

When the underlying market is closed during the ETF's session:

- Substitute liquid US-listed ADRs of the holdings. Avoid thin OTC lines (e.g. SSNLF for Samsung), whose last price can be days old
- Use sector futures (e.g., E-mini Nasdaq for tech-heavy ETFs)
- Flag the result as a **proxy** — explicitly note it is not an audited NAV

---

## 2. Dealer Gamma Exposure (GEX)

Black-Scholes gamma is `phi(d1) / (S * sigma * sqrt(T))`. For one 100-share contract, a 1% move changes the delta hedge by `100 * gamma * S * (0.01 * S) = gamma * S**2` dollars, so GEX per 1% is `OI * gamma * S**2`. The 100 multiplier and the 1% cancel; do not apply either again.

```python
import numpy as np
import pandas as pd
import yfinance as yf

def gex(symbol, max_expiries=8):
    """Dollar gamma exposure per 1% move, from Yahoo OI and IV."""
    t = yf.Ticker(symbol)
    spot = t.info["regularMarketPrice"]
    r = (yf.Ticker("^IRX").info.get("regularMarketPrice") or 4.0) / 100  # 13-week T-bill
    now, frames = pd.Timestamp.now(tz="America/New_York"), []
    for exp in t.options[:max_expiries]:
        T = (pd.Timestamp(f"{exp} 16:00", tz="America/New_York") - now).total_seconds() / (365 * 86400)
        if T <= 0:
            continue
        chain = t.option_chain(exp)
        for side, df in (("call", chain.calls), ("put", chain.puts)):
            d = df[["strike", "openInterest", "impliedVolatility"]].fillna(0).copy()
            frames.append(d.assign(side=side, expiry=exp, T=T))
    if not frames:
        return {"error": f"{symbol} has no listed options"}
    o = pd.concat(frames, ignore_index=True)
    has_oi = o["openInterest"] > 0
    ok = has_oi & o["impliedVolatility"].between(0.03, 5)  # Yahoo writes ~0 IV when there is no quote
    oi_kept = o.loc[ok, "openInterest"].sum() / max(o.loc[has_oi, "openInterest"].sum(), 1)
    o = o[ok].copy()
    sd = o["impliedVolatility"] * np.sqrt(o["T"])
    d1 = (np.log(spot / o["strike"]) + r * o["T"]) / sd + sd / 2
    o["gex"] = o["openInterest"] * np.exp(-d1**2 / 2) / np.sqrt(2 * np.pi) / (spot * sd) * spot**2
    g, n = o.groupby("side")["gex"].sum(), o.groupby("side")["openInterest"].sum()
    call, put = g.get("call", 0.0), g.get("put", 0.0)
    atm = o[(o["strike"] / spot - 1).abs() < 0.03]
    return {
        "spot": spot, "expiries": o["expiry"].nunique(), "oi_with_usable_iv": round(oi_kept, 2),
        "call_gex_$": call, "put_gex_$": put,
        "net_gex_$": call - put, "gross_gex_$": call + put,
        "call_put_oi": n.get("call", 0) / max(n.get("put", 0), 1),
        "atm_iv_median": atm["impliedVolatility"].median(),
        "top": o.nlargest(5, "gex")[["expiry", "strike", "side", "openInterest", "gex"]],
    }
```

If `oi_with_usable_iv` is well below 1, Yahoo had no quotes for much of the chain (common outside market hours); say the figure is understated, or rerun during the session. Open interest updates once a day, so it lags today's trades.

### Conventions

| | Assumed dealer book | Formula | Meaning |
|---|---|---|---|
| **Net** (SqueezeMetrics-style) | Long calls, short puts: customers sell calls and buy puts | call GEX - put GEX | Positive: dealers sell rallies and buy dips (stabilizing). Negative: the reverse (amplifying) |
| **Gross** | Short everything: customers bought both | call GEX + put GEX | Always amplifying; upper bound on hedging flow |

The net convention fits index products, where overwriting and put protection dominate. It has the wrong sign for calls when customers are the buyers, as in a retail call-buying rally: dealers are then short those calls, but net GEX reports them as stabilizing. For a suspected call-driven squeeze, lead with gross GEX and say it assumes customers are long.

### Sanity-checking published figures

Dollar GEX is quoted per $1 move, per 1% move, in shares, or in dollars, so check the unit. A quick ceiling: `GEX per 1% <= OI * S * 0.4 / (sigma * sqrt(T))`, reached only if every contract is at the money. A claim far above that has usually applied the 100 multiplier twice.

---

## 3. Convergence Timeline

Three time horizons matter — different mechanisms close the gap on each:

### Hours: AP creation/redemption arbitrage

The first-line mechanism. APs can correct an excess premium within minutes by creating new shares (sell premium-priced shares, buy underlying basket, deliver basket for new shares, pocket spread).

This breaks down when:

- The underlying market is **closed** (international ETF during US hours; weekend; holiday)
- The underlying basket is **illiquid** (APs can't source it cheaply)
- The issuer has **capped creation units** (rare; mostly seen in regulated commodity ETFs)
- Spread between bid/ask is widening (AP stepping back from market making)

Signal that AP arbitrage is impeded: the premium persists into the close, and bid/ask spread is wider than typical.

### Days: Options expiration & gamma decay

Even with AP arbitrage blocked, the gamma squeeze fuel decays as options approach expiration:

- Gamma of in- and out-of-the-money options fades as expiry nears, but at-the-money gamma *rises*, so a strike near spot can intensify hedging in the last days before it disappears at expiry
- After expiration, dealer hedges unwind (sell stock back), creating downward pressure on the ETF — sometimes referred to as a "gamma cliff"
- IV typically compresses post-event, reducing future hedging requirements

Check: where is the dominant strike's expiration? If it's within 5 trading days, the squeeze has a natural fuse.

### Weeks: Flow normalization

If structural inflows are still pushing into the ETF after the squeeze peaks, the premium can stay elevated for weeks. Watch:

- Daily change in shares outstanding (AUM also moves with price)
- Creation unit activity reported by the issuer
- Short interest in the ETF itself (sometimes shorts get squeezed alongside)

If flows normalize and APs catch up, the premium converges over 1–4 weeks even without an external catalyst.

---

## 4. Distinguishing a Real Gamma Squeeze from a Rally

| Indicator | Real squeeze | Routine rally |
|---|---|---|
| ETF move vs NAV proxy | ETF move >> NAV move (5pp+ excess) | Roughly aligned |
| ATM IV | Spiking — often 2x baseline | Stable or modestly higher |
| Call/Put OI ratio | > 2.5, often 3:1+ | Typically 1–1.5 |
| OI concentration | Single near-dated strike dominates | Diffuse across expirations |
| Gross GEX x move vs dollar volume | Large share of the day's volume | Small share |
| Bid/ask spread | Wider than recent average | Stable |
| Underlying market session | Often closed | Open |

The thresholds are rules of thumb. A move that hits most of these is consistent with a gamma squeeze; one or two points to fundamental repricing. Net GEX is left out because its sign is assumed, not observed (section 2).

---

## 5. Caveats

- **GEX is sensitive to dealer-positioning assumptions.** Always state the convention. A net-GEX number with a flipped sign convention is worse than no number at all.
- **NAV proxy ≠ official NAV.** End-of-day NAV is calculated by the fund administrator using closing prices in the home market plus FX adjustments. The holdings-weighted estimate is a directional proxy.
- **The dealer-share-of-volume figure is an upper bound.** It assumes every gamma-related share was hedged on the day; in practice hedging spreads over multiple sessions.
- **Implied volatility from yfinance is the option's quoted IV, not a fitted volatility surface.** It's adequate for GEX estimation but not for precise pricing.
- **This skill is descriptive, not predictive.** Estimating dealer hedging's share of today's volume does not tell you what tomorrow's flows will be.
