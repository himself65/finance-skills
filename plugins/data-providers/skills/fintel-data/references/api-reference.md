# Fintel Public Data API — Endpoint Reference

Base URL: `https://api.fintel.io`
Auth: `X-API-KEY: $FINTEL_API_KEY` header on every request (the legacy
`auth` header is accepted for compatibility; prefer `X-API-KEY`).
Docs: https://api.fintel.io/docs · OpenAPI: https://api.fintel.io/openapi.json
MCP: `https://mcp.fintel.io/mcp` (canonical) or `https://api.fintel.io/mcp`
(secondary) — JSON-RPC 2.0 over HTTP POST, same auth header, same
entitlements, tool names in the tables below.

Checked against the OpenAPI document on 2026-12-26. Fintel adds endpoints
often: for anything not listed, search `openapi.json` (no key needed) and
prefer operations with `"x-fintel-mcp-public-catalog": true`. Ones that ask
for `X-Fintel-Mobile-Token` are for Fintel's own app.

Contents: Security Master, Market Data, Short Interest & Borrow, Ownership &
Insiders, Fundamentals, Analyst Estimates, Options, Calendars, Leaderboards,
Data Definitions, Account & Application State, MCP Notes

All endpoints in this file are **GET** and read-only. Required
parameters are marked `*`. Path params `{country}` (ISO code, e.g. `us`)
and `{symbol}` (ticker, e.g. `AAPL`) apply to every `/v1/securities/...`
endpoint and are not repeated in the tables.

Error envelope: `{"error": {"code": "...", "message": "..."}}`.
Common codes: `unauthorized` (401, missing/invalid/revoked key —
response carries `WWW-Authenticate: ApiKey realm="fintel-api"`), 403
`not_entitled` (dataset or plan not enabled for the account), 429
`quota_exceeded` (`error.billing_recovery.reason` is `api_key_limit` or
`account_credits_exhausted`), `not_available` (503, downstream service down —
retry later). Success responses are `{data, meta}`; `meta` carries warnings,
freshness, and paging (`next_args`, `next_cursor`, `has_more`). The OpenAPI
document does not list response fields, so read them from the response.

---

## Security Master & Reference

| Endpoint | MCP tool | Params | Description |
|---|---|---|---|
| `/v1/securities` | `fintel.search_securities` | `query`* (ticker exact, name prefix, or exact CUSIP/ISIN/FIGI), `country`, `limit` (1-100, default 25) | Search the security master; returns active securities |
| `/v1/securities/{country}/{symbol}` | `fintel.get_security` | — | Full profile incl. `security_identifiers` history and `security_listings` on other exchanges |
| `/v1/identifiers/{type}/{value}` | `fintel.lookup_identifier` | `type`*: `cusip`, `isin`, `ticker`, `id`; `value`* | Resolve an external identifier to a security profile |
| `/v1/countries` | `fintel.list_countries` | — | Countries with active securities + counts |
| `/v1/countries/{countryCode}/securities` | `fintel.list_country_securities` | `limit`, `page` | Active securities in a country (alias: `/v1/countries/{countryCode}`) |
| `/v1/exchanges` | `fintel.list_exchanges` | — | Exchanges with active securities + counts |
| `/v1/exchanges/{exchangeCode}/securities` | `fintel.list_exchange_securities` | `limit`, `page` | Active securities on an exchange (alias: `/v1/exchanges/{exchangeCode}`) |

```bash
curl -s -H "X-API-KEY: $FINTEL_API_KEY" "https://api.fintel.io/v1/securities?query=apple&country=us&limit=5"
curl -s -H "X-API-KEY: $FINTEL_API_KEY" "https://api.fintel.io/v1/identifiers/cusip/037833100"
```

## Market Data / Prices

| Endpoint | MCP tool | Params | Description |
|---|---|---|---|
| `/v1/securities/{country}/{symbol}/eod` | `fintel.get_price_bars` | `period`: `1m`, `3m`, `6m`, `1y` (default), `2y`, `3y`, `5y`, `all` | EOD daily bars, split-adjusted as of `meta.split_adjustment_as_of_date` |
| `/v1/securities/{country}/{symbol}/last-price` | `fintel.get_last_price` | — (`session` is only echoed back; it does not select a session) | Latest trade price + previous close, daily change abs/pct, intraday high/low, WTD/MTD/YTD change, 52-week high/low with distance, volume, avg volume. US listings use the latest trade when available; otherwise the latest EOD close. `as_of` is the trade time |
| `/v1/securities/{country}/{symbol}/intraday-bars` | `fintel.get_intraday_bars` | `startDate`*, `endDate`* (max 7 days), `intervalMinutes`: 1, 5, 15, 30, 60; `session` | US only, IEX prints, so volume is not consolidated |

## Short Interest & Borrow

Fintel's signature datasets. `limit` is 1-90 and **defaults to 1**, the latest observation.

| Endpoint | MCP tool | Params | Description |
|---|---|---|---|
| `/v1/securities/{country}/{symbol}/short-interest` | `fintel.get_short_interest` | `limit` | Exchange-reported short interest (NYSE/NASDAQ-derived), days to cover, change. Use `split_adjusted_current_short_shares` for history; `change_percent` of 10 means 10%. **Must be enabled per account** — expect 403 otherwise |
| `/v1/securities/{country}/{symbol}/borrow-rate` | `fintel.get_borrow_rate` | — | Latest securities-lending borrow rate: fee rate, rebate rate, shares available to borrow. The inventory supplied is not market-wide |
| `/v1/securities/{country}/{symbol}/short-volume` | `fintel.get_short_volume` | `limit` | Trailing month by venue: short, short-exempt, total volume. Venue feeds overlap; do not sum them |
| `/v1/securities/{country}/{symbol}/fails-to-deliver` | `fintel.get_fails_to_deliver` | `limit` | Trailing-year SEC records (US): outstanding fail balance and price on each settlement date, not new fails |

```bash
curl -s -H "X-API-KEY: $FINTEL_API_KEY" "https://api.fintel.io/v1/securities/us/GME/borrow-rate"
curl -s -H "X-API-KEY: $FINTEL_API_KEY" "https://api.fintel.io/v1/securities/us/GME/short-volume?limit=90"
```

## Ownership & Insiders

| Endpoint | MCP tool | Params | Description |
|---|---|---|---|
| `/v1/securities/{country}/{symbol}/owners` | `fintel.get_security_owners` | `limit` (1-500, default 10), `cursor` | Latest 13F and N-PORT positions. Holders report for different periods. Values in USD |
| `/v1/securities/{country}/{symbol}/owners/activity` | `fintel.get_security_ownership_activity` | — | New and exited positions, concentration, filing freshness |
| `/v1/managers` then `/v1/managers/{managerId}/portfolio-changes` | `fintel.search_managers`, `fintel.get_manager_portfolio_changes` | `query`* | One fund's 13F changes over its two latest periods |
| `/v1/securities/{country}/{symbol}/insiders` | `fintel.get_security_insiders` | `count` | Reported insider transactions (SEC Form 3/4/5-derived), with raw transaction code and planned/derivative flags. `has_more` shows truncation |

## Fundamentals

| Endpoint | MCP tool | Params | Description |
|---|---|---|---|
| `/v1/securities/{country}/{symbol}/dividends` | `fintel.get_security_dividends` | `limit` (1-100, default 8), `offset` | Historical dividend payments |
| `/v1/securities/{country}/{symbol}/earnings` | `fintel.get_security_earnings` | `limit` (1-100, default 8), `offset` | Historical earnings reports and surprises. Conflicting provider values come back as null |
| `/v1/securities/{country}/{symbol}/financial-statements/{kind}` | `fintel.get_security_financial_statement` | `kind`*: `income`, `balance`, `cash_flow`; `period`: `annual` (default), `quarterly`, `ttm`; `source`: `sec`, `capital_iq`; `limit` (1-20) | Statements; values are unscaled decimal strings. No TTM balance sheet from SEC |
| `/v1/securities/{country}/{symbol}/data-points/{key}` | `fintel.get_security_data_point` | `key`* — a data-dictionary key | One financial metric by key; discover keys via data definitions below |

## Analyst Estimates

| Endpoint | MCP tool | Params | Description |
|---|---|---|---|
| `/v1/securities/{country}/{symbol}/price-targets` | `fintel.get_security_price_targets` | `limit` (1-100, default 12), `offset` | Analyst price targets: high, low, mean, median |
| `/v1/securities/{country}/{symbol}/analyst-ratings` | `fintel.get_security_analyst_ratings` | — | Aggregated buy/hold/sell recommendations |
| `/v1/securities/{country}/{symbol}/forecast` | `fintel.get_security_forecast` | — | Analyst sentiment, one-year revenue-growth percentage, recommendation scores. No EPS estimates |
| `/v1/securities/{country}/{symbol}/analyst-estimates` | `fintel.get_security_analyst_estimates` | `limit` (1-100, default 4 per metric and frequency), `offset` | EPS and revenue estimates by fiscal period, from one year back to two years ahead |

## Options (US listings)

Prefix `/v1/securities/{country}/{symbol}/options`. Without the Options Flow
plan several of these return a preview only.

| Suffix | MCP tool | Notes |
|---|---|---|
| `/chain` | `fintel.get_security_option_chain` | `expiration`, `min_strike`, `max_strike`, `limit` (max 60), `offset` |
| `/max-pain` | `fintel.get_security_max_pain` | By expiration |
| `/gamma-exposure` | `fintel.get_security_gamma_exposure` | Model estimate from open interest; does not observe dealer inventory |
| `/implied-volatility` | `fintel.get_security_implied_volatility` | ATM IV by expiration, IV percentiles; `/implied-volatility/history` takes `history_days` (1-183, default 30) |
| `/flow/summary`, `/flow/unusual` | `fintel.get_security_option_flow_summary`, `fintel.get_security_unusual_option_flow` | Session totals; sweeps and blocks |

## Calendars

Date rules for all four: `from` (ISO-8601, default today), `to` (default
`from` + 7 days, **max window 90 days**), `limit` (1-1000, default 100).

| Endpoint | MCP tool | Description |
|---|---|---|
| `/v1/calendar/earnings` | `fintel.get_earnings_calendar` | Market-wide earnings events. Also `country`, `security_type` (`COMMON` excludes funds), `min_market_cap`, `sort` (`date`, `market_cap`, `volume`), `offset` |
| `/v1/calendar/dividends` | `fintel.get_dividend_calendar` | Market-wide dividend events |
| `/v1/securities/{country}/{symbol}/calendar/earnings` | `fintel.get_security_earnings_calendar` | One security's earnings events |
| `/v1/securities/{country}/{symbol}/calendar/dividends` | `fintel.get_security_dividend_calendar` | One security's dividend events |

```bash
curl -s -H "X-API-KEY: $FINTEL_API_KEY" "https://api.fintel.io/v1/calendar/earnings?from=YYYY-MM-DD&to=YYYY-MM-DD&country=US&security_type=COMMON&sort=market_cap&limit=200"
```

## Leaderboards

| Endpoint | MCP tool | Params | Description |
|---|---|---|---|
| `/v1/leaderboards` | `fintel.list_leaderboards` | — | All available leaderboards (top/bottom performers by category) |
| `/v1/leaderboards/{key}` | `fintel.get_leaderboard` | — | Leaderboard metadata |
| `/v1/leaderboards/{key}/entries` | `fintel.get_leaderboard` | `limit` (1-500, default 50), `country`, `offset` | Ordered current entries. 503 `not_available` = ranking service down, retry later (not an empty result). `meta.preview: true` = only the top row, more needs a paid plan |
| `/v1/leaderboards/short-squeeze` | `fintel.get_short_squeeze_leaderboard` | `limit` | Same shape. Siblings: `short-interest`, `gainers`, `losers`, `volume`, `market-cap`, `dividend-yield` |

## Data Definitions (data dictionary)

| Endpoint | MCP tool | Params | Description |
|---|---|---|---|
| `/v1/data-definitions` | `fintel.list_data_definitions` | `query`, `tag`, `limit`, `page` | Search available metrics/attributes |
| `/v1/data-definitions/{key}` | `fintel.get_data_definition` | — | Detail for one metric/attribute key |

## Account & Application State (read-only subset)

| Endpoint | MCP tool | Description |
|---|---|---|
| `/v1/account` | `fintel.get_account` | Account profile |
| `/v1/billing/status` | — | Credit balance and plan; free to call |
| `/v1/stock-lists` | `fintel.list_stock_lists` | User's stock lists (watchlists) |
| `/v1/stock-lists/{stockListId}` | `fintel.get_stock_list` | One stock list |
| `/v1/stock-lists/{stockListId}/items` | `fintel.list_stock_list_items` | Symbols in a list |
| `/v1/stock-lists/{stockListId}/insiders` | — | Insider transactions across a list |
| `/v1/stock-lists/{stockListId}/owners` | — | Institutional owners across a list |
| `/v1/stock-lists/{stockListId}/filings` | — | Filings across a list |
| `/v1/alerts` | `fintel.list_alerts` | User's alerts |
| `/v1/alerts/{alertId}` | `fintel.get_alert` | One alert |
| `/v1/alert-messages` | `fintel.list_alert_messages` | Fired alert messages |
| `/v1/alert-definitions` | — | Available alert definitions |
| `/v1/screens` | — | User's saved screens |
| `/v1/follows` | — | User's follows |
| `/v1/teams`, `/v1/teams/{teamId}`, `/v1/teams/{teamId}/members` | `fintel.list_teams`, `fintel.get_team`, `fintel.get_team_members` | Team collaboration (read) |

The API also exposes write endpoints on these resources (POST/PUT/PATCH/
DELETE for stock lists, alerts, saved screens, research theses, teams,
portfolio connections). **This skill never calls them** — read-only by policy.

## MCP Notes

- Protocol: JSON-RPC 2.0 over HTTP POST to `https://mcp.fintel.io/mcp`.
- Same auth (`X-API-KEY` header), same entitlements, same backend as REST
  ("one data contract, two front doors").
- `tools/list` returns the account-aware live catalog — tools the key is
  actually entitled to. The public (unauthenticated) capability catalog
  is at https://mcp.fintel.io/#capabilities.
- Example raw call:
  ```bash
  curl -s -X POST https://mcp.fintel.io/mcp \
    -H "Content-Type: application/json" -H "X-API-KEY: $FINTEL_API_KEY" \
    -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
  ```
