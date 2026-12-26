# Earnings Recap: yfinance Reference

Shapes and traps for the data the skill fetches, checked against yfinance 1.9.0 (December 2026).

| Source | Shape | Watch for |
|---|---|---|
| `get_earnings_dates()` | DataFrame indexed by announcement timestamp (US Eastern), newest first: `EPS Estimate`, `Reported EPS`, `Surprise(%)` | `Surprise(%)` is in percent. Includes the next scheduled report. Returns `None` for funds. |
| `earnings_history` | index = fiscal quarter end, oldest first (latest is the last row); `epsActual`, `epsEstimate`, `epsDifference`, `surprisePercent`, `methodology` | `surprisePercent` is a decimal. The index is not the announcement date. |
| `quarterly_income_stmt` | `Total Revenue`, `Cost Of Revenue`, `Gross Profit`, `Operating Income`, `Net Income`, `Basic EPS`, `Diluted EPS` as rows; quarter ends as columns, newest first | Banks and insurers have no `Gross Profit` or `Operating Income`; use net margin. Older columns can be missing or all NaN. |
| `quarterly_cashflow` | `Operating Cash Flow`, `Capital Expenditure`, `Free Cash Flow` | Capital expenditure is negative. |
| `quarterly_balance_sheet` | `Total Assets`, `Total Debt`, `Cash And Cash Equivalents`, `Stockholders Equity` | |
| `recommendations` | `period`, `strongBuy`, `buy`, `hold`, `sell`, `strongSell` | Row 0 (`0m`) is the current month, row 1 the month before. |
| `news` | list of `{"id", "content"}` | Fields are nested: `item["content"]["title"]`, `["pubDate"]`, `["provider"]["displayName"]`, `["canonicalUrl"]["url"]`. |

Statement values are in `info["financialCurrency"]`, which for an ADR differs from the EPS currency (TSM: statements in TWD, EPS in USD).

## Margins and year-over-year growth

Match the year-ago quarter by date rather than by column position, because Yahoo sometimes skips a quarter.

```python
revenue = quarterly_income.loc["Total Revenue"].dropna()
year_ago_date = revenue.index[0] - pd.DateOffset(years=1)
match = [q for q in revenue.index if abs((q - year_ago_date).days) <= 20]
yoy_growth = revenue.iloc[0] / revenue[match[0]] - 1 if match else None

margins = {
    name: quarterly_income.loc[row] / quarterly_income.loc["Total Revenue"]
    for name, row in {"gross": "Gross Profit", "operating": "Operating Income", "net": "Net Income"}.items()
    if row in quarterly_income.index
}
```

## EPS basis

`methodology` is `gaap` or `normalized`, and Yahoo's default differs by company. Statement EPS is always GAAP, so the two can disagree widely: JPM's June 2026 quarter was a 5.9% beat normalized (6.14) and a 31.7% beat on GAAP (7.70). Compare an actual only with an estimate on the same basis. `ticker.get_earnings_history(methodology="gaap")` or `"normalized"` selects one (yfinance 1.8.0 or later).
