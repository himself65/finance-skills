# Adanos API Reference

Checked against the OpenAPI document, version 1.59.8, on 2026-12-26. For anything not listed here, fetch the live documents (no key needed): `https://api.adanos.com/llms.txt` (plain text) or `https://api.adanos.com/openapi.json`.

Contents: Conventions, Compare fields, Other endpoints, Plan limits, Errors

## Conventions

- Base URL `https://api.adanos.com`, header `X-API-Key: $ADANOS_API_KEY`.
- `{source}` is `reddit`, `x`, `news`, or `polymarket`; all paths start with `/{source}/stocks/v1`.
- `from`, `to`: `YYYY-MM-DD`, inclusive UTC days. `from` alone runs to today. `days` is deprecated.
- No dates: `/compare` and `/stock/{ticker}` cover the last 7 UTC days; `/trending` and `/market-sentiment` cover today only.
- Share classes: Reddit and X accept `BRK.B` and `BF-B`. On news and Polymarket use the company key (`BRK`), since `/stock/BRK.B` returns 422.

## Compare fields

`GET /{source}/stocks/v1/compare?tickers=TSLA,NVDA` (1 to 10 tickers) returns `period_days` and `stocks[]`.

All sources: `ticker`, `company_name`, `buzz_score` (0-100), `trend` (`rising`, `falling`, `stable`, or `null`), `trend_history` (daily buzz, oldest first), `sentiment_score` (-1 to +1 or `null`), `bullish_pct`, `bearish_pct`.

| Source | Additional fields |
|---|---|
| Reddit | `mentions`, `unique_posts`, `subreddit_count`, `total_upvotes` (net of downvotes) |
| X | `mentions`, `unique_tweets`, `unique_authors`, `total_upvotes` (likes) |
| News | `mentions`, `source_count` |
| Polymarket | `trade_count`, `market_count` (markets alive at any time in the period), `current_market_count` (open on the last day), `unique_traders`, `total_liquidity` (sum of daily USD balances over the period) |

## Other endpoints

| Path | Use |
|---|---|
| `/stock/{ticker}` | Detail for one ticker, with daily trend and top mentions or markets. `found: false` means supported but no data in the period |
| `/stock/{ticker}/explain` | Short explanation of why the stock is discussed (not on Polymarket) |
| `/trending` | Ranked list; `limit` 1-100 (default 20), `offset`, `type=stock` or `etf` |
| `/trending/sectors`, `/trending/countries` | Same, aggregated |
| `/market-sentiment` | One reading for the whole platform |
| `/search?q=` | Find a ticker by name |

News `/trending` endpoints also take `source`; other news endpoints reject it with 422. `/stock/{ticker}/mentions` (raw rows) needs the Professional plan.

## Plan limits

As of 2026-12-26 (https://adanos.com/pricing). A compare request counts once however many tickers it holds.

| Plan | Requests per month | Per minute | History | Commercial use |
|---|---|---|---|---|
| Free | 250 | 100 | 30 days | No |
| Hobby | 250,000 | 1,000 | 90 days | No |
| Professional | 2,500,000 | 1,000 | 365 days | Yes |

## Errors

| Status | Meaning |
|---|---|
| 400 | No valid ticker, or more than 10 |
| 401 | Key missing, invalid, or revoked |
| 403 | Period starts earlier than the plan allows, or the endpoint is not in the plan |
| 404 | Ticker not supported (detail endpoints; compare returns a zero row instead) |
| 422 | Bad parameter, `$` in a path ticker, or a period before the platform's first data |
| 429 | Per-minute limit (wait `Retry-After` seconds) or monthly quota (wait for the reset) |
