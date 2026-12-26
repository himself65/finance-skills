# Liquidity Metrics Reference

The main metrics are computed by `liquidity()` in `SKILL.md`. Contents: near-the-money option spreads · order book depth proxy · formula notes · edge cases

---

## Near-the-money option spreads

```python
import yfinance as yf
import pandas as pd

def options_spread(symbol, n=3):
    """Spreads for the n strikes on each side of spot, nearest expiration at least a week out."""
    t = yf.Ticker(symbol)
    if not t.options:
        return None
    info = t.info
    spot = info.get("regularMarketPrice")
    week = pd.Timestamp.now() + pd.Timedelta(days=7)
    expiry = next((e for e in t.options if pd.Timestamp(e) >= week), t.options[-1])
    chain, frames = t.option_chain(expiry), []
    for side, df in (("call", chain.calls), ("put", chain.puts)):
        near = pd.concat([df[df["strike"] <= spot].nlargest(n, "strike"),
                          df[df["strike"] > spot].nsmallest(n, "strike")]).sort_values("strike")
        near = near[["strike", "bid", "ask", "volume", "openInterest"]].assign(side=side)
        mid = (near["bid"] + near["ask"]) / 2
        near["spread_pct"] = ((near["ask"] - near["bid"]) / mid.where(near["bid"] > 0) * 100).round(2)
        frames.append(near)
    return {"expiry": expiry, "spot": spot, "market_state": info.get("marketState"),
            "table": pd.concat(frames, ignore_index=True)}
```

Select by strike, not by the `inTheMoney` flag: in-the-money puts have strikes *above* spot, so taking the tail of the ITM rows works for calls but returns the deepest strikes for puts. A `NaN` spread means there was no bid.

---

## Order book depth proxy

```python
def depth_proxy(symbol):
    t = yf.Ticker(symbol)
    info = t.info
    out = {"market_state": info.get("marketState"), "top_of_book": None,
           "volume_shape_pct": None, "options": None}
    if out["market_state"] == "REGULAR":
        out["top_of_book"] = {k: info.get(k) for k in ("bid", "bidSize", "ask", "askSize")}
    bars = t.history(period="5d", interval="30m")
    if not bars.empty:
        v = bars.groupby(bars.index.time)["Volume"].mean()
        out["volume_shape_pct"] = (v / v.sum() * 100).round(1).to_dict()
    if t.options:
        c = t.option_chain(t.options[0])
        out["options"] = {"expiry": t.options[0],
                          "call_oi": int(c.calls["openInterest"].sum()), "put_oi": int(c.puts["openInterest"].sum()),
                          "call_volume": int(c.calls["volume"].sum()), "put_volume": int(c.puts["volume"].sum())}
    return out
```

US equity volume is U-shaped: heaviest in the first and last half hours. The closing auction is only partly visible in Yahoo's intraday bars, so the last bucket understates it.

---

## Formula notes

- **Amihud (2002)**: `mean(|r_t| / dollar volume_t)`, in return per dollar. The paper scales by 10⁶; this skill uses 10⁹ so large caps are readable. Check the scale before comparing with other sources. For a trend, use `(ret.abs() / dollar_vol).rolling(20).mean() * 1e9`.
- **Effective spread** (`2 × |trade price - midpoint|`) needs tick data, which Yahoo does not have. The quoted spread is an upper estimate of the cost for small orders.
- **Total one-way cost** = half the spread + impact. Round trip = full spread + 2 × impact.
- **Dollar volume** uses adjusted closes; over the default 3 months the dividend adjustment is negligible. For multi-year windows, fetch with `auto_adjust=False`.
- **Float**: `floatShares` excludes insider and restricted holdings. For multi-class companies, `sharesOutstanding` covers one class while `floatShares` may cover all classes or another one (on 2026-12-26 GOOGL showed 5.9B outstanding and an 11.0B float; BRK-B's float was 1.2M against 1.4B outstanding). `liquidity()` drops a float above shares outstanding or below 2% of it.

---

## Edge cases

- **Volume spikes**: if `volume_cv` is above 1, the mean overstates what is available on a typical day; use the median as V in the impact model.
- **Zero-volume days**: dropped from Amihud (division by zero), which makes a very illiquid stock look better than it is. Report `zero_volume_days` alongside.
- **Extended hours**: use regular hours only (the yfinance default); `prepost=True` adds thin trading.
- **ADRs**: liquidity can differ from the home listing, which may be the better venue for a large order.
- **ETFs**: on-screen volume understates capacity, because authorized participants can create shares from the underlying basket. Judge large orders by the liquidity of the holdings.
- **Low-priced stocks**: at $1 and above the minimum quote increment is $0.01, so a $2 stock cannot quote tighter than 50 bps. Below $1 it is $0.0001 (SEC Rule 612). A $0.005 increment for some tightly quoted stocks is adopted but deferred to November 2027 (SEC order of June 2026).
