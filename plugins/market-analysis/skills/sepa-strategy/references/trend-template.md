# Trend Template — 8 Mandatory Conditions

The trend template is a pre-entry qualification filter. All 8 conditions must be satisfied simultaneously. If any condition fails, skip the stock entirely — don't waste time on deeper analysis.

## The 8 Conditions

### MA Staircase (Conditions 1-5)

These five conditions establish that the stock has a healthy, stacked bullish moving average alignment.

**Condition 1: Price > 150MA AND Price > 200MA**
The stock must be trading above both its 150-day and 200-day moving averages. This confirms it is in a long-term uptrend, not struggling below key support levels.

**Condition 2: 150MA > 200MA**
The 150-day MA must be above the 200-day MA. This is a critical component of the bullish MA hierarchy.

**Condition 3: 200MA trending up for at least 1 month (ideally 4-5 months)**
The 200MA slope must be positive and sustained. This confirms the long-term trend is healthy and not just a temporary bounce. To check: compare today's 200MA value with the value from 1 month ago (and ideally 4-5 months ago). It should be higher now.

**Condition 4: 50MA > 150MA AND 50MA > 200MA**
The short-term moving average leads the pack. This shows strong recent momentum.

**Condition 5: Price > 50MA**
The stock is above its short-term trend line. This confirms even near-term momentum is positive.

**Summary**: The complete MA hierarchy is: **Price > 50MA > 150MA > 200MA**, with 200MA sloping upward.

### Price Position (Conditions 6-7)

**Condition 6: Price ≥ 30% above 52-week low (the more the better)**
30% is the threshold usually attributed to *Trade Like a Stock Market Wizard* (2013); *Think & Trade Like a Champion* (2017) is cited with 25%. Between 25% and 30%, report it as marginal. This proves the stock has truly left its bottom and is in a genuine uptrend — not just a minor bounce off lows. Calculate as: (Current Price / 52-Week Low − 1) × 100%.

**Condition 7: Price within 25% of 52-week high (the closer the better)**
The stock should be trading near its highs, not 50% off a peak. Ideally it's near or making new 52-week highs. Calculate as: (1 − Current Price / 52-Week High) × 100%. Must be ≤ 25%.

### Relative Strength (Condition 8)

**Condition 8: Relative Strength ranking > 70th percentile (prefer 85-90+)**
Only trade true market leaders. RS measures how a stock's 12-month price performance ranks against the entire market. Stocks in the top 15% (RS > 85) are real leaders; those below the 70th percentile are laggards.

**Sources for RS**: IBD's RS Rating (also in MarketSurge, formerly MarketSmith). It ranks weighted 12-month performance, with the latest quarter counted double, against all stocks. RSI (Relative Strength Index) is an unrelated oscillator and is not a substitute, and neither is a chart's price-ratio "relative strength" line.

Without a rating, use the script's excess return over the S&P 500 as a proxy and mark the condition Unknown. Beating the index does not establish a 70th-percentile rank.

## Compute the conditions

Checked on yfinance 1.9.0, 2026-12-26.

```python
import yfinance as yf

def closes(t):
    return yf.Ticker(t).history(period="2y", auto_adjust=False)

h, spx = closes("NVDA"), closes("^GSPC")["Close"]
c, v = h["Close"], h["Volume"]
if len(c) < 252:
    raise SystemExit(f"Only {len(c)} sessions: a recent listing cannot pass the full template")
ma = {n: c.rolling(n).mean() for n in (20, 50, 150, 200)}
p, m50, m150, m200 = c.iloc[-1], *(ma[n].iloc[-1] for n in (50, 150, 200))
lo, hi = h["Low"].tail(252).min(), h["High"].tail(252).max()

def weighted(s):  # latest quarter counted double, as in IBD-style ratings
    r = [s.iloc[-1] / s.iloc[-1 - 63 * k] - 1 for k in (1, 2, 3)] + [s.iloc[-1] / s.iloc[-252] - 1]
    return 100 * (0.4 * r[0] + 0.2 * (r[1] + r[2] + r[3]))

checks = {
    "1 price > 150MA, 200MA": p > m150 and p > m200,
    "2 150MA > 200MA": m150 > m200,
    "3 200MA rising 1 month": m200 > ma[200].iloc[-22],
    "4 50MA > 150MA, 200MA": m50 > m150 and m50 > m200,
    "5 price > 50MA": p > m50,
    "6 >= 30% above 52w low": p >= 1.30 * lo,
    "7 within 25% of 52w high": p >= 0.75 * hi,
}
print(h.index[-1].date(), f"price {p:.2f} 50/150/200MA {m50:.2f}/{m150:.2f}/{m200:.2f}")
for k, ok in checks.items():
    print("Pass" if ok else "Fail", k)
print(f"above low {p/lo-1:.1%}, below high {1-p/hi:.1%}, 200MA vs 5 months ago {m200/ma[200].iloc[-106]-1:+.1%}")
print(f"volume / prior 20-day average {v.iloc[-1] / v.iloc[-21:-1].mean():.2f}")
print(f"RS proxy: weighted return {weighted(c):.1f} vs S&P 500 {weighted(spx):.1f}")
```

- `auto_adjust=False` keeps prices as charted (split-adjusted only). The default also adjusts for dividends, which shifts 52-week levels and averages for dividend payers.
- During market hours the last row is a partial day, so its volume ratio understates the session. Judge breakout volume after the close.
