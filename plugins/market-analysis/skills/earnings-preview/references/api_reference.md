# Earnings Preview: yfinance Reference

Shapes and traps for the data the skill fetches, checked against yfinance 1.9.0 (December 2026).

| Source | Shape | Watch for |
|---|---|---|
| `calendar` | dict: `Earnings Date` (list of dates), `Is Earnings Date Estimate`, `Ex-Dividend Date`, `Dividend Date`, `Earnings High/Low/Average`, `Revenue High/Low/Average` | Two dates mean a window. The estimate flag needs yfinance 1.9.0 or later. Empty for funds. |
| `get_earnings_dates()` | DataFrame indexed by announcement timestamp (US Eastern), newest first: `EPS Estimate`, `Reported EPS`, `Surprise(%)` | `Surprise(%)` is in percent. Returns `None` for funds. |
| `earnings_estimate` | index `0q`, `+1q`, `0y`, `+1y`; columns `avg`, `low`, `high`, `yearAgoEps`, `numberOfAnalysts`, `growth`, `currency`, `methodology` | `0q` is the quarter not yet reported. `growth` is a decimal. |
| `revenue_estimate` | same index; `avg`, `low`, `high`, `numberOfAnalysts`, `yearAgoRevenue`, `growth`, `currency` | Raw units. For an ADR the currency can differ from the EPS currency (TSM: revenue in TWD, EPS in USD). |
| `earnings_history` | index = fiscal quarter end, oldest first; `epsActual`, `epsEstimate`, `epsDifference`, `surprisePercent`, `methodology` | `surprisePercent` is a decimal (0.037 = 3.7%). |
| `analyst_price_targets` | dict: `current`, `low`, `high`, `mean`, `median` | Can be empty without coverage. |
| `recommendations` | `period`, `strongBuy`, `buy`, `hold`, `sell`, `strongSell` | Row 0 (`0m`) is the current month; the last row is the oldest. |
| `quarterly_income_stmt` | line items as rows, quarter ends as columns, newest first | Row names have spaces (`Total Revenue`, `Diluted EPS`). Banks and insurers have no `Gross Profit` or `Operating Income`. Values are in `info["financialCurrency"]`. |

## EPS basis

`methodology` is `gaap` or `normalized`, and Yahoo's default differs by company (December 2026: GAAP for AAPL and NKE, normalized for JPM and TSM). Statement EPS is always GAAP and, for an ADR, per ordinary share, so it need not match `earnings_history`: JPM's June 2026 quarter was 6.14 normalized and 7.70 GAAP. To put figures on one basis, ask for it:

```python
eps_gaap = ticker.get_earnings_estimate(methodology="gaap")
history_gaap = ticker.get_earnings_history(methodology="gaap")
```

The `methodology` argument needs yfinance 1.8.0 or later.

## Missing data

yfinance usually returns an empty frame or `None` rather than raising, so test for both. Empty estimates mean Yahoo has no analyst coverage for the ticker, which is common for small caps and some foreign listings.
