# yfinance API Reference

Shapes and traps checked against yfinance 1.9.0 (December 2026). If an attribute or column is missing, print `yfinance.__version__` and the frame's columns first: Yahoo and yfinance both change them.

## Contents

- [Prices](#prices): `history`, `download`, limits, timezones
- [Company info](#company-info)
- [Financial statements](#financial-statements)
- [Corporate actions](#corporate-actions)
- [Options](#options)
- [Analysis and estimates](#analysis-and-estimates)
- [Ownership](#ownership)
- [Calendar and earnings dates](#calendar-and-earnings-dates)
- [News and search](#news-and-search)
- [Screener](#screener)
- [Sector and industry](#sector-and-industry)
- [Failure modes](#failure-modes)

The examples share this setup:

```python
import yfinance as yf
import pandas as pd
ticker = yf.Ticker("AAPL")
```

---

## Prices

### `ticker.history()`

Columns: Open, High, Low, Close, Volume, Dividends, Stock Splits. Prices are adjusted for splits and dividends by default (`auto_adjust=True`); pass `auto_adjust=False` for the raw close plus an `Adj Close` column.

```python
hist = ticker.history(period="1mo")                            # daily
hist = ticker.history(start="2025-01-01", end="2026-01-01")    # end is exclusive
hist = ticker.history(period="1y", interval="1wk")
hist = ticker.history(period="5d", interval="5m", prepost=True)  # prepost only affects intraday intervals
hist = ticker.history(period="1mo", repair=True)               # needs scipy: pip install "yfinance[repair]"
```

Periods: `1d`, `5d`, `1mo`, `3mo`, `6mo`, `1y`, `2y`, `5y`, `10y`, `ytd`, `max`; other counts such as `7mo` also work.
Intervals: `1m`, `2m`, `5m`, `15m`, `30m`, `60m`, `90m`, `1h`, `1d`, `5d`, `1wk`, `1mo`, `3mo`.

Intraday limits (exceeding one returns an empty frame plus a log line, not an exception):

| Interval | How far back |
|---|---|
| 1m | last 30 days, at most 8 days per request (loop over windows for more) |
| 2m, 5m, 15m, 30m, 90m | last 60 days |
| 60m, 1h | last 730 days |

During market hours the last daily bar is the session in progress, so its Close is a live price.

### `yf.download()` for several tickers

```python
data = yf.download(["AAPL", "MSFT"], period="1y", progress=False)
closes = data["Close"]                 # one column per ticker

data = yf.download(["AAPL", "MSFT"], period="1y", group_by="ticker", progress=False)
apple_close = data["AAPL"]["Close"]    # ticker first, field second

one = yf.download("AAPL", period="1mo", progress=False, multi_level_index=False)
```

Columns are a (field, ticker) MultiIndex even for a single ticker, so `data["Close"]` is a DataFrame there unless you pass `multi_level_index=False`.

### Timezones

`ticker.history()` always returns a tz-aware index in the exchange's timezone. `yf.download()` returns a tz-naive index for daily and longer intervals. Comparing or joining the two without converting raises `TypeError` or matches nothing.

```python
hist = ticker.history(period="1y")
start = pd.Timestamp.now(tz=hist.index.tz) - pd.Timedelta(days=90)
recent = hist[hist.index >= start]

hist.index = hist.index.tz_localize(None)    # to join with daily yf.download() output
```

---

## Company info

```python
info = ticker.info
price = info.get("currentPrice") or info.get("regularMarketPrice")   # ETFs and indices have only the second
```

Common keys: `shortName`, `sector`, `industry`, `industryKey`, `marketCap`, `previousClose`, `trailingPE`, `forwardPE`, `beta`, `fiftyDayAverage`, `twoHundredDayAverage`, `fiftyTwoWeekHigh`, `fiftyTwoWeekLow`, `averageVolume`, `longBusinessSummary`, `currency` (quote), `financialCurrency` (statements).

- Use `.get()`: keys vary by security type.
- `dividendYield` is already in percent (0.31 means 0.31%), while `trailingAnnualDividendYield` and an ETF's `yield` are decimals.
- An unknown symbol gives a near-empty dict, not an exception.
- `ticker.fast_info` is deprecated since 1.9.0 and no longer faster; use `info`.

---

## Financial statements

```python
ticker.income_stmt             # also balance_sheet, cashflow
ticker.quarterly_income_stmt   # also quarterly_balance_sheet, quarterly_cashflow
ticker.ttm_income_stmt         # also ttm_cashflow
ticker.valuation               # P/E, P/S, P/B, EV multiples: current plus past quarters
```

Rows are line items with spaces (`Total Revenue`, `Operating Income`, `Diluted EPS`, `Free Cash Flow`, `Stockholders Equity`); columns are period ends, newest first. About four years or five quarters are populated, and older columns can be all NaN.

- Banks and insurers have no `Gross Profit` or `Operating Income` row; check `in df.index`.
- Values are in `info["financialCurrency"]`, which for an ADR differs from the quote currency (TSM: TWD statements, USD price), so convert before computing a ratio.
- New statements can appear days or weeks after a report; check `df.columns[0]`.

---

## Corporate actions

```python
ticker.dividends        # Series
ticker.splits           # Series
ticker.actions          # DataFrame with both
ticker.capital_gains    # funds only
```

`dividends` and `splits` are stamped at the market open (09:30) while daily bars are stamped at midnight. To line them up, use the Dividends column of `history()` or call `.index.normalize()`.

---

## Options

```python
expirations = ticker.options                 # tuple of date strings
chain = ticker.option_chain(expirations[1])  # raises ValueError for a date not in the tuple
calls, puts = chain.calls, chain.puts
spot = chain.underlying["regularMarketPrice"]
```

Columns: contractSymbol, lastTradeDate, strike, lastPrice, bid, ask, change, percentChange, volume, openInterest, impliedVolatility (decimal), inTheMoney, contractSize, currency.

There are no Greeks; compute them from the implied volatility. Prefer the bid/ask midpoint to `lastPrice`, which can be days old (check `lastTradeDate`). Outside market hours bid and ask can be 0 and the implied volatility meaningless.

---

## Analysis and estimates

```python
ticker.analyst_price_targets   # dict: current, low, high, mean, median
ticker.recommendations         # period, strongBuy, buy, hold, sell, strongSell
ticker.upgrades_downgrades     # Firm, ToGrade, FromGrade, Action, priceTargetAction, currentPriceTarget, priorPriceTarget
ticker.earnings_estimate       # avg, low, high, yearAgoEps, numberOfAnalysts, growth, currency, methodology
ticker.revenue_estimate        # avg, low, high, numberOfAnalysts, yearAgoRevenue, growth, currency
ticker.eps_trend               # current, 7daysAgo, 30daysAgo, 60daysAgo, 90daysAgo, currency, methodology
ticker.eps_revisions           # upLast7days, upLast30days, downLast30days, downLast7Days, currency, methodology
ticker.growth_estimates        # stockTrend, indexTrend (S&P 500)
ticker.earnings_history        # epsActual, epsEstimate, epsDifference, surprisePercent, methodology
```

- Estimate frames are indexed `0q` (the quarter not yet reported), `+1q`, `0y`, `+1y`.
- `recommendations` row 0 (`0m`) is the current month; the last row is the oldest.
- `earnings_history` is indexed by fiscal quarter end, oldest first; `surprisePercent` is a decimal.
- `downLast7Days` has a capital D, unlike its siblings.
- `methodology` says whether EPS is `gaap` or `normalized`, and the default differs by company. Choose one with, for example, `ticker.get_earnings_history(methodology="gaap")`.
- `ticker.sustainability` is deprecated and empty: Yahoo dropped ESG data.

---

## Ownership

```python
ticker.major_holders
ticker.institutional_holders   # Date Reported, Holder, pctHeld, Shares, Value, pctChange
ticker.mutualfund_holders      # same columns
ticker.insider_transactions    # Shares, Value, URL, Text, Insider, Position, Transaction, Start Date, Ownership
ticker.insider_roster_holders
ticker.get_shares_full(start="2025-01-01")   # share count over time
```

`pctHeld` and `pctChange` are decimals. In `insider_transactions` the `Transaction` column is blank; read `Text` for sale, grant, or gift.

---

## Calendar and earnings dates

```python
cal = ticker.calendar                        # dict
cal.get("Earnings Date")                     # list of dates
cal.get("Is Earnings Date Estimate")         # True until the company confirms the date (1.9.0+)
ticker.get_earnings_dates(limit=12)          # EPS Estimate, Reported EPS, Surprise(%) (in percent)
```

`get_earnings_dates()` is indexed by announcement timestamp (US Eastern), newest first, and returns `None` for funds. `limit` can go up to 100.

---

## News and search

`ticker.news` nests each story under `content`; `yf.Search(...).news` is flat (`title`, `publisher`, `link`, `providerPublishTime`).

```python
for item in ticker.news:
    story = item["content"]
    url = (story.get("canonicalUrl") or story.get("clickThroughUrl") or {}).get("url")
    print(story["pubDate"], story["title"], story["provider"]["displayName"], url)

search = yf.Search("Tesla")
search.quotes    # symbol, shortname, exchange, quoteType, ...
search.news
```

---

## Screener

```python
from yfinance import EquityQuery

query = EquityQuery("and", [
    EquityQuery("gt", ["intradaymarketcap", 1_000_000_000]),
    EquityQuery("btwn", ["peratio.lasttwelvemonths", 0, 20]),   # "lt 20" alone also matches loss-making companies
    EquityQuery("eq", ["sector", "Technology"]),
    EquityQuery("eq", ["region", "us"]),
    EquityQuery("is-in", ["exchange", "NMS", "NYQ"]),           # without this, OTC listings of foreign companies appear
])
result = yf.screen(query, size=25, sortField="intradaymarketcap", sortAsc=False)   # size: 250 at most
symbols = [q["symbol"] for q in result["quotes"]]   # result["total"] is the full match count

gainers = yf.screen("day_gainers", count=10)        # predefined screens take count, not size
```

Operators: `eq`, `is-in`, `btwn`, `gt`, `gte`, `lt`, `lte`, `and`, `or`. An unknown field raises `ValueError` (`marketcap` is invalid, `intradaymarketcap` is right). List what is allowed with `query.valid_fields` and `query.valid_values`, and the predefined names with `yf.PREDEFINED_SCREENER_QUERIES`. `yf.FundQuery` and `yf.ETFQuery` screen funds and ETFs.

---

## Sector and industry

```python
tech = yf.Sector("technology")
tech.overview          # dict
tech.industries        # DataFrame indexed by industry key
semis = yf.Industry("semiconductors")
semis.top_companies    # DataFrame indexed by symbol: name, rating, market weight
```

Sector keys: basic-materials, communication-services, consumer-cyclical, consumer-defensive, energy, financial-services, healthcare, industrials, real-estate, technology, utilities. For one company use `info["sectorKey"]` and `info["industryKey"]`.

---

## Failure modes

yfinance usually logs a problem and returns an empty frame, `None`, or a near-empty dict instead of raising, so test the result as well as catching exceptions.

```python
from yfinance.exceptions import YFRateLimitError

try:
    hist = ticker.history(period="1mo")
    if hist.empty:
        print("No data: check the symbol, the date range, or the intraday limit")
except YFRateLimitError:
    print("Rate limited: wait before retrying and fetch fewer tickers")
```
