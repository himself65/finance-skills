# Estimate Analysis: yfinance Reference

Shapes and traps for the data the skill fetches, checked against yfinance 1.9.0 (December 2026).

All estimate frames are indexed `0q` (the quarter not yet reported), `+1q`, `0y` (current fiscal year), `+1y`.

| Source | Columns | Watch for |
|---|---|---|
| `earnings_estimate` | `avg`, `low`, `high`, `yearAgoEps`, `numberOfAnalysts`, `growth`, `currency`, `methodology` | `growth` is a decimal (0.127 = 12.7%). |
| `revenue_estimate` | `avg`, `low`, `high`, `numberOfAnalysts`, `yearAgoRevenue`, `growth`, `currency` | Raw units. For an ADR the currency can differ from the EPS currency (TSM: revenue in TWD, EPS in USD). |
| `eps_trend` | `current`, `7daysAgo`, `30daysAgo`, `60daysAgo`, `90daysAgo`, `currency`, `methodology` | |
| `eps_revisions` | `upLast7days`, `upLast30days`, `downLast30days`, `downLast7Days`, `currency`, `methodology` | `downLast7Days` has a capital D, unlike its siblings. |
| `growth_estimates` | `stockTrend`, `indexTrend` | Decimals. `indexTrend` is the S&P 500. Yahoo no longer supplies industry, sector, or past-5-year growth. The extra `LTG` (long-term growth) row is usually filled for the index only. |
| `earnings_history` | `epsActual`, `epsEstimate`, `epsDifference`, `surprisePercent`, `methodology` | Indexed by fiscal quarter end, oldest first. `surprisePercent` is a decimal. |

## Revision math

```python
trend, rev = ticker.eps_trend, ticker.eps_revisions
rows = {}
for p in trend.index:
    now = trend.loc[p, "current"]
    row = {f"chg_{d}d_%": (now / trend.loc[p, f"{d}daysAgo"] - 1) * 100
           if trend.loc[p, f"{d}daysAgo"] > 0 else None   # % change is meaningless from a loss or zero
           for d in (7, 30, 60, 90)}
    for d, up, down in ((7, "upLast7days", "downLast7Days"), (30, "upLast30days", "downLast30days")):
        n = rev.loc[p, up] + rev.loc[p, down]
        row[f"up/down_{d}d"] = f"{rev.loc[p, up]:.0f}/{rev.loc[p, down]:.0f}"
        row[f"ratio_{d}d"] = rev.loc[p, up] / n if n else None
    rows[p] = row
revisions = pd.DataFrame(rows).T
print(revisions.to_string())
```

## Peer growth

Yahoo has no industry aggregate, so compare with named peers. Keep it to a handful to avoid rate limits.

```python
top = yf.Industry(info["industryKey"]).top_companies.index
peers = [s for s in top if s != ticker.ticker][:4]
peer_growth = pd.DataFrame({s: yf.Ticker(s).earnings_estimate["growth"] for s in peers})
```

## EPS basis

`methodology` is `gaap` or `normalized`, and Yahoo's default differs by company (December 2026: GAAP for AAPL and NKE, normalized for JPM and TSM). When comparing companies, or an estimate with statement EPS (always GAAP), request one basis with `ticker.get_earnings_estimate(methodology="normalized")`; `get_eps_trend`, `get_eps_revisions`, and `get_earnings_history` take the same argument (yfinance 1.8.0 or later).

## Missing data

yfinance usually returns an empty frame rather than raising, so check `.empty`. Empty estimates mean Yahoo has no analyst coverage for the ticker.
