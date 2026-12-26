---
name: tradingview-reader
description: >
  Read the user's local TradingView desktop app through opencli: quotes, options
  chains with greeks and per-strike IV, options expiries, screener results across
  stocks, crypto, forex, futures, and bonds, gainers and losers, news headlines and
  full stories, alerts (active, fired, offline fires), watchlists including colored
  flag lists, symbol search, chart state, and chart screenshots. Use this skill
  whenever the user asks for any of these from TradingView ("TV") — for example an
  options chain, puts, or IV skew for a ticker, an oversold-stock screen, their red
  flag list, which alerts fired, or a screenshot of their chart. Needs the macOS app, logged in.
  For plain quotes, price history, or fundamentals without the app, prefer yfinance-data.
  Read-only: it never places trades or edits watchlists, alerts, or layouts.
---

# TradingView Reader (Read-Only)

If your host has not already executed the shell probes below (for example, in Codex), run the commands inside the `!` wrappers with its shell tool before choosing a setup path. Use the actual output; if shell access is unavailable, report that limitation.

Reads TradingView's desktop macOS app for quotes, options chains, and chart state via [opencli](https://github.com/jackwener/opencli) and a CDP attach to the running TradingView.app process. Powered by the `tradingview` adapter in this repo's [`opencli-plugins/tradingview`](https://github.com/himself65/finance-skills/tree/main/opencli-plugins/tradingview) tree, which is not built into opencli.

**This skill is read-only.** Designed for analysis: pulling options chains, checking IV/greeks, capturing chart state. It does NOT place trades, post ideas, modify watchlists, or change chart layouts.

> **Headless alternative**: for plain quotes, price history, basic screens, or a greeks-free options chain, use `yfinance-data` (Yahoo Finance data, no desktop app, no relaunch). Use *this* skill for greeks and per-strike IV, indicator-based screens, and account-bound data (watchlists, alerts, charts, TV news).

**Important**: Unlike browser-based opencli readers (twitter, linkedin), this one talks directly to a running TradingView desktop app over Chrome DevTools Protocol. The user must (a) have `TradingView.app` installed, and (b) be logged in inside that app. The adapter handles relaunching with the debug port.

**How it works**: data commands read the app's session cookies over CDP and call TradingView's HTTP APIs from Node directly, so no Browser Bridge extension is needed.

---

## Step 1: Ensure opencli + Adapter Are Installed and Ready

**Current environment status:**

```
!`command -v opencli >/dev/null 2>&1 && opencli tradingview status -f json 2>&1 | head -c 600 || echo "NOT_INSTALLED"`
```

Read the output (the `status` command exits 0 even when the app is unreachable, so go by `connected`):

- **`"connected":true`**: ready, go to Step 2.
- **`"connected":false`**: the adapter works but the app has no debug port. Launch it (below).
- **`Unknown command: tradingview`**: link the adapter, then launch.
- **`NOT_INSTALLED`**: install opencli 2.x with `npm install -g @jackwener/opencli` (Node.js 24 or later), link the adapter, then launch.

### Link the adapter

```bash
REPO=~/.opencli/finance-skills
if [ -d "$REPO/.git" ]; then git -C "$REPO" pull --ff-only; else git clone --depth 1 https://github.com/himself65/finance-skills.git "$REPO"; fi
mkdir -p ~/.opencli/clis
[ -e ~/.opencli/clis/tradingview ] || ln -s "$REPO/opencli-plugins/tradingview" ~/.opencli/clis/tradingview
opencli adapter check tradingview
```

The link is skipped when `~/.opencli/clis/tradingview` already exists. On opencli 1.x, use `opencli plugin install github:himself65/finance-skills/tradingview` instead; 2.x removed that command and ignores plugins installed with it.

### Launch TradingView with the debug port

```bash
opencli tradingview launch
```

This quits the running TradingView and reopens it with `--remote-debugging-port=9222`; it is needed once per app session. Ask the user first, because unsaved chart changes can be lost. If port 9222 is taken, use `launch --port 9333` and set `OPENCLI_CDP_ENDPOINT=http://127.0.0.1:9333` for every later command.

---

## Step 2: Identify What the User Needs

### Setup / chart inspection

| User Request | Command | Key Flags |
|---|---|---|
| Setup / connection check | `opencli tradingview status` | — |
| Relaunch app with CDP | `opencli tradingview launch` | `--port 9222` |
| What's on the chart | `opencli tradingview chart-state` | `--tab <id>` |
| Screenshot a chart | `opencli tradingview screenshot --output ~/charts/nvda.png` | `--tab <id>` |

### Quotes + options

| User Request | Command | Key Flags |
|---|---|---|
| Spot quote | `opencli tradingview quote --ticker X` | `--exchange NASDAQ` |
| Options chain (full) | `opencli tradingview options-chain --ticker X` | `--exchange` |
| Options chain (one expiry, ATM band) | `opencli tradingview options-chain --ticker X --expiry YYYY-MM-DD` | `--type call\|put`, `--strikes-around-spot N` |
| List expiries | `opencli tradingview options-expiries --ticker X` | — |

### Screener

| User Request | Command | Key Flags |
|---|---|---|
| Generic screener (stocks/crypto/forex/futures/bonds) | `opencli tradingview screener --market america --columns ...` | `--filter <json>`, `--sort field:desc`, `--limit N`, `--label-product` |
| Oversold US stocks | see the example in Step 3 | — |
| Top crypto by market cap | `opencli tradingview screener --market coin --columns "name,close,change,market_cap_calc" --sort market_cap_calc:desc --limit 50` | — |
| Symbol search / autocomplete | `opencli tradingview search --query "nvidia"` | `--type stock\|funds\|crypto\|...`, `--exchange`, `--country` |

### News

| User Request | Command | Key Flags |
|---|---|---|
| Global news headlines | `opencli tradingview news --limit 25` | `--category`, `--area`, `--section`, `--provider` |
| News for a specific ticker | `opencli tradingview news --symbol NASDAQ:AAPL` | `--limit`, `--section recommendation\|insider_trading\|...` |
| Full story by id | `opencli tradingview news --id <story-id>` | `--lang en` |

### Watchlists + alerts

| User Request | Command | Key Flags |
|---|---|---|
| List all watchlists | `opencli tradingview watchlists` | — |
| Symbols in one watchlist | `opencli tradingview watchlists --id <wl-id>` | — |
| Colored-flag list (red/orange/yellow/green/blue/purple) | `opencli tradingview watchlists --color red` | — |
| List all alerts | `opencli tradingview alerts --type list` | — |
| Active alerts | `opencli tradingview alerts --type active` | — |
| Recently triggered alerts | `opencli tradingview alerts --type triggered` | — |
| Alerts that fired while offline | `opencli tradingview alerts --type offline` | — |
| Full alert log | `opencli tradingview alerts --type log` | — |

---

## Step 3: Execute the Command

### General pattern

```bash
opencli tradingview options-expiries --ticker SNDK          # pick an expiry from here
opencli tradingview options-chain --ticker SNDK --expiry <YYYY-MM-DD> -f json
opencli tradingview options-chain --ticker NVDA --expiry <YYYY-MM-DD> --strikes-around-spot 8 -f csv
opencli tradingview quote --ticker SPY --exchange AMEX -f json

# US-listed common stocks and ADRs above $2B with 1h RSI below 30, by volume
opencli tradingview screener --market america \
  --columns "name,close,change,RSI|60,volume,market_cap_basic" \
  --filter '[{"left":"exchange","operation":"in_range","right":["NASDAQ","NYSE","AMEX"]},{"left":"subtype","operation":"nequal","right":"preferred"},{"left":"market_cap_basic","operation":"greater","right":2000000000},{"left":"RSI|60","operation":"less","right":30}]' \
  --sort volume:desc --limit 20
```

### Key rules

1. **Output is JSON by default** in opencli 2.x: rows are under `data` in `{"ok":true,"data":[...]}`, and a failure is `{"ok":false,"error":{...}}` with a nonzero exit code. Use `-f csv`, `-f md`, or `-f table` for bare rows.
2. **Always pass `--expiry` to `options-chain`.** The default strike band applies to each expiry, so all expiries together still return hundreds of rows, and thousands with `--strikes-around-spot 0`.
3. **`iv` is one value per strike, the same for the call and the put.** Measure skew across strikes, for example the 25-delta put's `iv` minus the 25-delta call's, never as call IV against put IV at one strike. `bid_iv` and `ask_iv` are per contract.
4. **`--exchange` defaults to `NASDAQ`** and a wrong one returns no data. TradingView files NYSE Arca ETFs under `AMEX` (SPY, IWM, GLD); QQQ is `NASDAQ`; NYSE stocks need `NYSE`; the S&P 500 index is `SP:SPX`, so `--exchange SP --ticker SPX`. When unsure, run `search` first.
5. **For `screener`, choose `--columns` deliberately** — it controls both the request and the output table. Include `name` and any field used in `--filter` or `--sort`. Append `|TF` for an indicator's timeframe, e.g. `RSI|60` for 1-hour RSI. The default columns are sensible for stocks but should be replaced for crypto / forex / futures (different field catalogs). For `futures`, also filter by `exchange` (e.g. CME, NYMEX), because Indian NSE single-stock futures otherwise dominate a volume sort.
6. **For US screens, exclude OTC names.** `america` includes them, and the default sort by volume puts sub-penny stocks on top. Keep the `exchange` clause and a market-cap floor as in the example above. Keep the `subtype` clause too: preferred shares carry the issuer's full market cap, so they pass the floor. A misspelled column name comes back as `null`, not as an error.
7. **For `screener`, `--filter` is JSON** — array of `{left, operation, right}` clauses. Always single-quote the JSON in shell to avoid escaping issues. See `references/commands.md` for the operations cheat sheet.
8. **For `news`, narrow the feed early** — the global feed is firehose-level. Use `--symbol`, `--category`, `--section`, or `--provider` before raising `--limit`. Check `published`: some section and area combinations return only old stories.
9. **For `watchlists` and `alerts`, default to summary** — a user asking "what's in my watchlists?" wants list names + counts, not every symbol.
10. **Read-only.** No trades, no watchlist edits, no alert creation/deletion, no chart writes — the adapter intentionally does not expose write endpoints (`/append`, `/replace`, `/create_alert`, etc.), so don't look for workarounds.

### Output columns

- `quote` — `symbol`, `description`, `close`, `change`, `change_abs`, `currency`, `time`
- `options-chain` — `expiry`, `dte`, `strike`, `type`, `bid`, `ask`, `mid`, `iv`, `delta`, `gamma`, `theta`, `vega`, `rho`, `theo`, `bid_iv`, `ask_iv`, `symbol`
- `options-expiries` — `expiry`, `dte`, `contracts_count`
- `screener` — dynamic; one column per `--columns` entry, plus `symbol`. (Default: `name`, `close`, `change`, `volume`, `market_cap_basic`, `sector.tr`.)
- `search` — `symbol`, `description`, `type`, `exchange`, `country`, `currency`
- `news` (list mode) — `id`, `published`, `provider`, `title`, `urgency`, `related_symbols`, `link`
- `news` (story mode, `--id` set) — `id`, `published`, `provider`, `title`, `body`, `tags`, `link`
- `watchlists` — `id`, `name`, `symbol_count`, `symbols` (one comma-separated string)
- `alerts` — `id`, `name`, `symbol`, `type`, `condition`, `value`, `active`, `status`, `fired_at`
- `chart-state` — `layout_id`, `symbol`, `interval`, `url`, `tab_id`
- `screenshot` — `path`, `bytes`, `tab_id`

---

## Step 4: Present the Results

1. **Lead with the structure summary** — for an options chain, state spot price, expiry being shown, ATM strike, and IV regime first; then the table. For a screener, lead with the filters applied and the number of rows shown; the total match count is not returned, so do not present the row count as the total.
2. **Filter aggressively before showing** — never paste a 3,000-row chain or a 500-row screener. Default to ATM ± 6 strikes per expiry for chains; for screeners cap to top 20 unless the user asks for more.
3. **Highlight skew** — when showing both calls and puts, note the skew across strikes (OTM puts against OTM calls) if material.
4. **For chart-state**, report symbol and interval; offer to screenshot.
5. **For news (list mode)**, group by provider and lead with timestamps in the user's likely timezone (or always UTC ISO if uncertain). Include the link so the user can open the story. For story mode (`--id` set), summarize the body and link it rather than pasting the whole story.
6. **For watchlists**, summarize counts before listing symbols (e.g. "3 watchlists: Earnings (24 syms), AI plays (12 syms), Hedges (8 syms)"). Don't dump 100-symbol watchlist contents unless asked.
7. **For alerts**, group by status (active vs triggered/fired) and order recent firings by `fired_at` desc. Don't expose alert ids unless the user explicitly asks.
8. **For screener results**, surface the top movers / extreme values in plain prose first, then the table.
9. **Treat sessions as private** — never expose CDP target IDs, cookies, or layout IDs unless the user asks.

---

## Error Reference

| Error | Cause | Fix |
|---|---|---|
| `Unknown command: tradingview` | Adapter not linked | Step 1 |
| `Cannot reach CDP at http://127.0.0.1:9222` | App running without the debug port, or not running | `opencli tradingview launch` (ask first) |
| `No tradingview.com cookies found`, `unauthorized`, `Login required` | Logged out | The user logs in inside the desktop app |
| `No TradingView tab found` | App open but no TradingView page loaded | Open any chart or symbol page, then retry |
| `No quote returned`, `Empty chain`, `No options for` | Usually the wrong exchange | `opencli tradingview search --query <name>`, then pass `--exchange` |
| `No <ticker> contracts expire on` | Expiry not listed | Pick one from `options-expiries` |
| `alerts ...: no_such_endpoint` | TradingView changed its alerts API | Report it; do not tell the user they have no alerts |
| HTTP 429 | Rate limited | Wait a few seconds, then retry |

---

## Reference Files

- `references/commands.md` — Every command with all flags, output examples, and analyst workflows
