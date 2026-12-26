---
name: fintel-data
description: >
  Query Fintel (fintel.io) institutional market data through its REST API or
  official MCP server. Use this skill whenever the user mentions Fintel or asks about
  short interest, short interest ratio or days to cover, short squeeze data, borrow
  rate or cost to borrow, shares available to borrow, daily short volume,
  fails-to-deliver (FTD), 13F institutional owners ("who owns X"), insider buying or
  selling from SEC Form 3/4/5, analyst price targets, ratings and forecasts, dividend
  or earnings history and calendars, EOD or last prices, security lookup by ticker,
  CUSIP, ISIN, or FIGI, Fintel leaderboards, or their Fintel watchlists and alerts.
  Read-only: GET endpoints only.
---

# Fintel Data Skill

If your host has not already executed the shell probes below (for example, in Codex), run the commands inside the `!` wrappers with its shell tool before choosing a setup path. Use the actual output; if shell access is unavailable, report that limitation.

Fintel ([fintel.io](https://fintel.io)) is an institutional-grade market
intelligence platform.
Its strongest datasets are the ones most other providers lack: **short
interest, borrow rates, short volume, fails-to-deliver, 13F institutional
ownership, and insider transactions**.

Fintel exposes two surfaces backed by the same data contract:

| Surface | Endpoint | Auth | Best for |
|---|---|---|---|
| **REST** | `https://api.fintel.io/v1/*` | `X-API-KEY` header | Default — curl from any CLI agent |
| **MCP** | `https://mcp.fintel.io/mcp` | `X-API-KEY` header | MCP-native clients, tool auto-discovery |

Both require a Fintel API key. **This skill is read-only** — only call
GET endpoints. The API also exposes write endpoints (stock lists, alerts,
saved screens, research theses, portfolio connections); do not call them.

---

## Step 1: Resolve FINTEL_API_KEY

The skill resolves `FINTEL_API_KEY` in this order:
1. `FINTEL_API_KEY` environment variable
2. `FINTEL_API_KEY` in `.env` in the current directory
3. `FINTEL_API_KEY` in `.env` at the git repo root (so a worktree inherits the key from the main checkout)

```
!`if [ -n "$FINTEL_API_KEY" ]; then echo "KEY_FROM_ENV_VAR"; elif [ -f .env ] && grep -qE "^FINTEL_API_KEY=" .env; then echo "KEY_FROM_LOCAL_DOTENV:$(pwd)/.env"; else GIT_COMMON=$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null); if [ -n "$GIT_COMMON" ]; then ROOT=$(dirname "$GIT_COMMON"); if [ -f "$ROOT/.env" ] && grep -qE "^FINTEL_API_KEY=" "$ROOT/.env"; then echo "KEY_FROM_ROOT_DOTENV:$ROOT/.env"; else echo "KEY_NOT_SET"; fi; else echo "KEY_NOT_SET"; fi; fi`
```

Then act on the result:

- `KEY_FROM_ENV_VAR` — use `$FINTEL_API_KEY` directly in curl calls.
- `KEY_FROM_LOCAL_DOTENV:<path>` / `KEY_FROM_ROOT_DOTENV:<path>` — load once before calling:
  ```bash
  export FINTEL_API_KEY=$(grep -E "^FINTEL_API_KEY=" <path> | head -1 | cut -d= -f2- | sed 's/^["'\'']//;s/["'\'']$//')
  ```
- `KEY_NOT_SET` — ask the user for their key. Keys come with a Fintel API
  plan ([fintel.io](https://fintel.io), docs at
  [api.fintel.io/docs](https://api.fintel.io/docs)). They can either
  `export FINTEL_API_KEY="..."` or add `FINTEL_API_KEY=...` to `.env` at
  the repo root (preferred for worktrees).

---

## Step 2: Resolve the Security

Most endpoints are addressed by `{country}/{symbol}` — an ISO country
code plus ticker, e.g. `us/AAPL`. Default to `us` when the user gives
only a ticker.

If the ticker is ambiguous or the user gives a company name, CUSIP,
ISIN, or FIGI, resolve it first:

```bash
# name / ticker / CUSIP / ISIN / FIGI search
curl -s -H "X-API-KEY: $FINTEL_API_KEY" "https://api.fintel.io/v1/securities?query=apple&country=us"
# exact identifier lookup (type: cusip, isin, ticker, id)
curl -s -H "X-API-KEY: $FINTEL_API_KEY" "https://api.fintel.io/v1/identifiers/isin/US0378331005"
```

---

## Step 3: Match the Request to an Endpoint

| User wants | Endpoint | Notes |
|---|---|---|
| Short interest, days to cover | `/v1/securities/{country}/{symbol}/short-interest` | Exchange-reported. Returns only the latest settlement unless `limit` is set (max 90). Must be enabled per account; 403 means not entitled |
| Borrow rate, cost to borrow, shares available | `/v1/securities/{country}/{symbol}/borrow-rate` | Latest fee rate, rebate rate, shares available. One lender inventory, not the whole market |
| Daily short volume | `/v1/securities/{country}/{symbol}/short-volume` | Latest observation unless `limit` is set (max 90); covers the trailing month, one row per venue |
| Fails-to-deliver / FTD | `/v1/securities/{country}/{symbol}/fails-to-deliver` | US only. Latest observation unless `limit` is set (max 90); covers the trailing year |
| Institutional owners / 13F holders | `/v1/securities/{country}/{symbol}/owners` | 13F and N-PORT positions. 10 per page by default, `limit` up to 500, then `cursor` |
| Insider transactions / Form 4 | `/v1/securities/{country}/{symbol}/insiders` | SEC Form 3/4/5-derived; `count` param |
| Analyst price targets | `/v1/securities/{country}/{symbol}/price-targets` | High, low, mean, median; 12 observations by default |
| Analyst buy/hold/sell ratings | `/v1/securities/{country}/{symbol}/analyst-ratings` | Aggregated recommendations |
| Revenue / EPS estimates | `/v1/securities/{country}/{symbol}/analyst-estimates` | By fiscal period; four per metric and frequency by default. `/forecast` is not this: it returns sentiment and one-year revenue growth |
| Income, balance sheet, cash flow | `/v1/securities/{country}/{symbol}/financial-statements/{kind}` | `kind`: income, balance, cash_flow; `period`: annual, quarterly, ttm |
| EOD price history | `/v1/securities/{country}/{symbol}/eod` | `period`: 1m, 3m, 6m, 1y (default), 2y, 3y, 5y, all |
| Latest price + derived stats | `/v1/securities/{country}/{symbol}/last-price` | 52w high/low, WTD/MTD/YTD change. `as_of` is the time of the trade; outside a live feed this is the last EOD close |
| Dividend history | `/v1/securities/{country}/{symbol}/dividends` | Eight events by default; `limit`, `offset` |
| Earnings history and surprises | `/v1/securities/{country}/{symbol}/earnings` | Eight events by default; `limit`, `offset` |
| Upcoming earnings (one stock / market-wide) | `/v1/securities/{country}/{symbol}/calendar/earnings` or `/v1/calendar/earnings` | `from`/`to` ISO dates, default today +7d, max 90d window |
| Upcoming dividends (one stock / market-wide) | `/v1/securities/{country}/{symbol}/calendar/dividends` or `/v1/calendar/dividends` | Same window rules |
| A specific fundamental metric | `/v1/securities/{country}/{symbol}/data-points/{key}` | Discover keys via `/v1/data-definitions?query=...` |
| Options max pain, gamma exposure, IV, flow | `/v1/securities/{country}/{symbol}/options/...` | US only; paths in the reference. Partly gated by the Options Flow plan |
| Top squeeze candidates | `/v1/leaderboards/short-squeeze` | Also `/short-interest`, `/gainers`, `/losers`, `/volume`, `/market-cap`, `/dividend-yield` |
| Other ranked lists | `/v1/leaderboards` then `/v1/leaderboards/{key}/entries` | 503 not_available means retry later |
| Security profile, listings, identifier history | `/v1/securities/{country}/{symbol}` | |
| User's watchlists | `/v1/stock-lists`, `/v1/stock-lists/{id}/items` | Also `/insiders`, `/owners`, `/filings` per list |
| User's alerts | `/v1/alerts`, `/v1/alert-messages` | |
| Account, credits left | `/v1/account`, `/v1/billing/status` | The billing call is free |

Full parameter details, country/exchange discovery endpoints, and more
curl examples: read `references/api-reference.md`.

---

## Step 4: Call the API

```bash
curl -s -H "X-API-KEY: $FINTEL_API_KEY" \
  "https://api.fintel.io/v1/securities/us/AAPL/short-volume?limit=90" | python3 -m json.tool
```

- **Set `limit` for any trend question.** Short interest, short volume, and
  FTD return a single observation by default.

- Success responses are JSON; some carry a `meta` object (warnings,
  freshness, status). Surface `meta.warnings` to the user when present.
- Errors return `{"error": {"code": "...", "message": "..."}}`: 401
  `unauthorized` (bad or missing key), 403 `not_entitled` (dataset or plan
  not enabled for the account), 429 `quota_exceeded` (credits or the key's
  limit used up; `error.billing_recovery` says which, and retrying does not
  help), 503 `not_available` (retry later; not empty data).
- Usage is metered per account — batch thoughtfully; don't poll.

---

## Step 5: MCP Alternative (Optional)

For MCP-native setups, the same tools are discoverable from the official
server (tool names like `fintel.get_short_interest`,
`fintel.get_security_owners` — REST parity, same entitlements):

```bash
claude mcp add --transport http fintel https://mcp.fintel.io/mcp --header "X-API-KEY: your_key_here"
```

Prefer REST via curl when shell access is available — it needs no setup
beyond the key. Use MCP when the user explicitly asks for it or shell
access is restricted (note: neither works on Claude.ai's sandbox).

---

## Step 6: Respond to the User

- Format numbers cleanly: prices to 2 decimals, percentages to 1-2
  decimals, share counts with commas or abbreviations (2.3M, 1.1B).
- For short data: contextualize — short interest as % of float, days to
  cover, borrow fee. Keep the measures apart: short volume is a day's
  trading activity, not open short interest, and its venue rows can overlap,
  so do not add them up. FTD quantities are outstanding balances on a date,
  not new fails, so do not sum them across dates or infer naked shorting.
  Across a split, use the `split_adjusted_*` or `comparable_*` fields. High borrow fee + falling shares
  available is the classic squeeze setup; present the data, not a
  prediction.
- For ownership/insiders: use tables (holder, shares, change, date).
  Distinguish buys from sells and option exercises in Form 4 data.
- Note the data source: "Fintel" with dataset provenance (SEC 13F, Form
  3/4/5, NYSE/NASDAQ short reports) and the as-of or settlement date.
- Never turn the data into a trading recommendation, price target, or
  squeeze call — present facts and let the user draw conclusions.

---

## Reference Files

- `references/api-reference.md` — REST endpoint reference: the main GET
  endpoints with parameters, defaults, limits, error semantics, MCP tool
  name mapping, and curl examples.
