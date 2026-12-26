# Fundamental Requirements

Contents: EPS (Earnings Per Share) Growth · Revenue Growth · Profit Margins · Institutional Ownership · Catalysts (Bonus Factor) · Fundamental Rating Summary

SEPA is not purely technical. Studies of past big winners, which the method builds on, found that most showed strong quarterly EPS growth before their largest advance. Fundamentals separate real leaders from momentum-only plays.

## EPS (Earnings Per Share) Growth

### Quarterly EPS

| Tier | Growth Rate | Significance |
|---|---|---|
| Minimum threshold | ≥ 20% | Below this = disqualify |
| Preferred range | 25% – 50% | Most successful cases cluster here |
| Superperformers | 50%+ | Seen in the biggest winners |

### EPS Acceleration — The Most Critical Factor

Raw growth isn't enough. The growth rate must be **accelerating**: this quarter's EPS growth rate > last quarter's EPS growth rate.

- Last quarter +20% → this quarter +28% = **accelerating** (bullish)
- Last quarter +30% → this quarter +22% = **decelerating** (warning signal, even though +22% looks decent)

Deceleration often precedes price peaks. The market prices in future expectations, so slowing growth can trigger selling even if absolute numbers look fine.

### Getting the numbers from yfinance

`quarterly_income_stmt` holds about five usable quarters, enough for only one year-over-year growth rate. Acceleration needs at least two, so use reported EPS from the earnings calendar:

```python
import yfinance as yf
e = yf.Ticker("NVDA").get_earnings_dates(limit=16)["Reported EPS"].dropna().sort_index()
prior = e.shift(4)
print((100 * (e - prior) / prior.where(prior > 0)).round(1).dropna())
```

These are usually adjusted (non-GAAP) figures, while the statements are GAAP: compare like with like and say which was used. Growth from a zero or negative base is not meaningful, so those rows are dropped. Check that rows are one quarter apart before trusting the four-row shift. `income_stmt` gives about four fiscal years, which is just enough for three annual growth rates. Both checked on yfinance 1.9.0, 2026-12-26.

### Annual EPS

- Past 3 years: each year ≥ 25% growth
- Most recent year's growth rate > prior year's rate (annual acceleration)
- Avoid one-off spikes (1-2 quarters of high growth that isn't sustained)

## Revenue Growth

| Tier | Growth Rate | Notes |
|---|---|---|
| Minimum | Annual ≥ 15% | Below this, growth sustainability is questionable |
| Preferred | Quarterly ≥ 20-25% | Strong real demand signal |
| Red flag | EPS growing but revenue flat/declining | "Fake growth" — driven by cost-cutting, layoffs, or buybacks, not real business expansion |

**Why revenue and EPS must both grow**: If EPS grows 30% but revenue only grows 2%, the growth comes from cost optimization rather than genuine business expansion. This is rarely sustainable.

## Profit Margins

Margins are often overlooked but critically important:

**Healthy signs:**
- Gross margin stable or expanding quarter-over-quarter
- Net margin stable or expanding
- Indicates pricing power and strengthening competitive advantage

**Danger signs:**
- Gross margin contracting quarter-over-quarter
- Even if EPS is still growing, be cautious
- Indicates intensifying competition or loss of pricing power
- Growth sustained by scale rather than efficiency — may collapse suddenly

## Institutional Ownership

Institutional buying is the fuel that drives sustained Stage 2 advances. Retail money alone cannot push a stock through a multi-month uptrend.

**What to look for:**
- Number of institutional holders increasing quarter-over-quarter
- Top-tier funds and hedge funds initiating positions
- Check 13F filings (quarterly institutional disclosure in the US)
- Tools: Finviz, WhaleWisdom. 13F data arrives up to 45 days after quarter end, so it can be over four months old

**Institutional ownership increasing = real demand. Decreasing = distribution warning.**

## Catalysts (Bonus Factor)

Catalysts can dramatically amplify a move:

- New product achieving major success
- New CEO bringing transformational strategy
- FDA drug approval
- Winning large government or enterprise contracts
- Entering entirely new markets
- Disruptive technology breakthrough

**With catalyst**: potential 50-100%+ advance
**Without catalyst**: typically 15-25% before stalling

## Fundamental Rating Summary

| Grade | EPS Growth | EPS Status | Revenue | Recommendation |
|---|---|---|---|---|
| **A** | > 30% | Positive, accelerating | Growing in sync | Top-tier growth stock — prioritize |
| **B** | 20-30% | Positive | Growing | Meets the minimum |
| **C** | 0-20% | Positive | Modest growth | Below the 20% quarterly minimum — does not qualify |
| **D** | Negative | Losing money | Declining | Does not meet SEPA criteria — skip |
