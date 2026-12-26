# opencli TradingView Command Reference (Read-Only)

Contents: [status](#status) · [launch](#launch) · [quote](#quote) · [options-expiries](#options-expiries) · [options-chain](#options-chain) · [screener](#screener) · [search](#search) · [news](#news) · [watchlists](#watchlists) · [alerts](#alerts) · [chart-state](#chart-state) · [screenshot](#screenshot) · [Limitations](#limitations)

Setup is in Step 1 of `SKILL.md`. Every command also takes `-f json|jsonl|yaml|md|csv|table`; with opencli 2.x the default is JSON with the rows under `data`. Field behavior below was checked against the live endpoints in December 2026.

---

### status

CDP connection state and open TradingView tabs. Always exits 0; read `connected`.

**Output:** `connected`, `tabs[]` (`id`, `type`, `url`, `title`), `endpoint`, and `error` when not connected.

---

### launch

Quits a running TradingView and reopens it with the debug port. macOS only. Ask the user first.

| Flag | Default | Notes |
|---|---|---|
| `--port` | `9222` | For another port, set `OPENCLI_CDP_ENDPOINT=http://127.0.0.1:<port>` for all later commands |

**Output:** `port`, `pid` (of the `open` helper, not the app), `ready`. If `ready` is false, the app did not quit or is still starting; run `status` again after a few seconds.

---

### quote

```bash
opencli tradingview quote --ticker AAPL
opencli tradingview quote --ticker SPY --exchange AMEX
```

| Flag | Default | Notes |
|---|---|---|
| `--ticker` | required | e.g. `AAPL`, `BRK.B` |
| `--exchange` | `NASDAQ` | `NYSE`; `AMEX` for NYSE Arca ETFs (`NYSEARCA` is accepted and mapped); `SP` for SPX; `CBOE` for VIX |

**Output:** `symbol`, `description`, `close`, `change` (percent), `change_abs`, `currency`, `time` (when TradingView answered, not the last trade)

---

### options-expiries

`--ticker` (required), `--exchange` (default `NASDAQ`), `--include-expired` (default off).

**Output:** `expiry`, `dte`, `contracts_count`

---

### options-chain

One row per expiry, strike, and type.

```bash
# One expiry, ATM ± 6 strikes, calls and puts
opencli tradingview options-chain --ticker SNDK --expiry <YYYY-MM-DD>

# Calls only, every strike
opencli tradingview options-chain --ticker NVDA --expiry <YYYY-MM-DD> --type call --strikes-around-spot 0
```

| Flag | Default | Notes |
|---|---|---|
| `--ticker` | required | Underlying |
| `--exchange` | `NASDAQ` | Of the underlying |
| `--expiry` | all | ISO date from `options-expiries` |
| `--type` | both | `call` or `put` |
| `--strikes-around-spot` | `6` | Strikes on each side of spot, per expiry. `0` = every strike |
| `--include-expired` | off | |

**Output:** `expiry`, `dte`, `strike`, `type`, `bid`, `ask`, `mid`, `iv`, `delta`, `gamma`, `theta`, `vega`, `rho`, `theo`, `bid_iv`, `ask_iv`, `symbol` (`OPRA:SNDK270115C2090.0` style)

IVs are decimals (`0.45` = 45%). There is no volume or open interest; use `yfinance-data` for those.

- `mid` is `null` when nothing is quoted (bid and ask both 0; seen on every sampled SPX row on a weekend without a login). `theo` still has a model value, but say it is not a market price.
- SPX lists `SPX` (AM-settled) and `SPXW` (PM-settled) contracts on the same expiry and strike, so a strike can appear twice with different `iv`. Compare within one root, read from `symbol`.

#### Analyst workflows

- **Skew:** pull one expiry with `--strikes-around-spot 0`, take the put with delta nearest −0.25 and the call nearest +0.25, and subtract their `iv`. The call and put at the same strike share one `iv`, so comparing them always gives zero.
- **Term structure:** compare the ATM `iv` across expiries (`--strikes-around-spot 1`).
- **Liquidity before a multi-leg structure:** compute `(ask - bid) / mid` per leg; on liquid names avoid legs above roughly 5 to 10%.
- **`theo` against `mid`:** a large gap more often means a stale or wide quote than a mispricing. Check that `iv` sits between `bid_iv` and `ask_iv`.

---

### screener

```bash
# Specific tickers instead of a filter
opencli tradingview screener --tickers "NASDAQ:AAPL,NASDAQ:MSFT,NYSE:KO" \
    --columns "name,close,change,market_cap_basic,price_earnings_ttm"

# Largest crypto coins
opencli tradingview screener --market coin \
    --columns "name,close,change,market_cap_calc" --sort market_cap_calc:desc --limit 50
```

| Flag | Default | Notes |
|---|---|---|
| `--market` | `america` | See below |
| `--columns` | `name,close,change,volume,market_cap_basic,sector.tr` | Append `|TF` for a timeframe: minutes (`RSI|60`, `RSI|240`), `1W`, or `1M`. No suffix means daily |
| `--filter` | — | JSON array of `{left, operation, right}`, combined with AND |
| `--sort` | `volume:desc` | `field:asc` or `field:desc` |
| `--tickers` | — | Comma-separated `EXCH:SYM` |
| `--limit` / `--offset` | `50` / `0` | Limit is clamped to 1–500 |
| `--label-product` | `screener-stock` | Analytics tag; leave as is |

**Markets:** countries such as `america`, `uk`, `germany`, `france`, `japan`, `india`, `china`, `hongkong`, `korea`, `taiwan`, `australia`, `canada`, `brazil`, `israel`, `ksa` (Saudi Arabia); asset classes `crypto` (exchange pairs), `coin` (coins by market cap), `forex`, `futures`, `bond`, `cfd`, `economics2`; and `global`.

**Operations:** `equal`, `nequal`, `greater`, `egreater`, `less`, `eless`, `in_range` (also takes a list of allowed values), `not_in_range`, `empty`, `nempty`, `match` (substring), `nmatch`, `crosses`, `crosses_above`, `crosses_below`, `above%`, `below%`. `right` can be a number, a list, or another field name (`{"left":"close","operation":"crosses_above","right":"SMA50"}`).

**Common stock fields:**

- Price: `close`, `open`, `high`, `low`, `change`, `change_abs`, `gap`, `volume`, `volume_change`, `price_52_week_high`
- Fundamentals: `market_cap_basic`, `price_earnings_ttm`, `price_book_fq`, `dividend_yield_recent`, `earnings_per_share_basic_ttm`, `eps_surprise_percent_fq`, `revenue_ttm`, `total_debt`, `return_on_equity_fy`
- Technicals: `RSI`, `MACD.macd`, `MACD.signal`, `BB.upper`, `BB.lower`, `SMA50`, `SMA200`, `ATR`, `ADX`, `Aroon.Up`, `Aroon.Down`, `Mom`, `Stoch.K`, `Stoch.D`
- TradingView rating: `Recommend.All`, `Recommend.MA`, `Recommend.Other` (−1 to 1)
- Categories: `type`, `subtype`, `exchange`, `country`, `sector.tr`, `industry.tr`

A wrong field name in `--columns` returns `null` without an error. Look names up in the live catalog, which exists per market:

```bash
curl -s https://scanner.tradingview.com/america/metainfo | jq -r '.fields[].n' | grep -i earnings
```

---

### search

```bash
opencli tradingview search --query "nvidia"
opencli tradingview search --query "9988" --country HK
```

| Flag | Default | Notes |
|---|---|---|
| `--query` | required | |
| `--type` | all | `stock`, `funds`, `index`, `futures`, `forex`, `crypto`, `bond`, `economic`, `dr`, `cfd`, `option`, `structured` |
| `--exchange`, `--country` | — | `NYSE`, `AMEX`, ...; ISO-2 country |
| `--lang`, `--limit`, `--offset` | `en`, `20`, `0` | |

**Output:** `symbol` (`EXCH:SYM`), `description`, `type`, `exchange`, `country`, `currency`

---

### news

```bash
opencli tradingview news --symbol NASDAQ:AAPL --limit 10
opencli tradingview news --section recommendation --limit 20
opencli tradingview news --id "<story id from the list>"
```

| Flag | Default | Notes |
|---|---|---|
| `--id` | — | Fetch one full story instead of the list |
| `--symbol` | — | `EXCH:SYM` |
| `--category` | — | `base`, `stock`, `etf`, `futures`, `forex`, `crypto`, `index`, `bond`, `economic` |
| `--area` | — | `WLD`, `AME`, `EUR`, `ASI`, `OCN`, `AFR` |
| `--section` | — | `press_release`, `financial_statement`, `insider_trading`, `esg`, `corp_activity`, `recommendation`, `prediction`, `markets_today`, `survey`, `analysis` |
| `--provider` | — | Hyphenated code: `reuters`, `dow-jones`, `cointelegraph` |
| `--lang`, `--limit` | `en`, `25` | The feed holds at most about 200 headlines |

**Output (list):** `id`, `published`, `provider`, `title`, `urgency`, `related_symbols`, `link`. **Output (story):** `id`, `published`, `provider`, `title`, `body`, `tags`, `link`.

- Check `published` before calling anything news. As of December 2026 `--section analysis` stops in 2024, and `--section markets_today --area AME` returned stories months old while `markets_today` alone was current.
- `--symbol` with `--section` is often empty. An unknown `--provider` also gives an empty list, not an error. Drop the extra filter and scan the ticker's full list.

---

### watchlists

```bash
opencli tradingview watchlists              # all lists
opencli tradingview watchlists --id <id>    # one list
opencli tradingview watchlists --color red  # flag list: red, orange, yellow, green, blue, purple
```

**Output:** `id`, `name`, `symbol_count`, `symbols` (one comma-separated string). `--id` and `--color` are mutually exclusive.

---

### alerts

| `--type` | Returns |
|---|---|
| `list` (default) | All alerts, active and paused |
| `active` | Armed alerts only |
| `triggered`, `log` | Alerts that fired (both read the same feed) |
| `offline` | Alerts that fired while the user was offline |

**Output:** `id`, `name`, `symbol`, `type`, `condition`, `value`, `active`, `status`, `fired_at`

The fired-alert endpoints were replaced by TradingView in 2026 and the new ones are unverified with a logged-in account. If one fails, report the error and offer `--type list`; never turn an error into "nothing fired".

---

### chart-state

`--tab <id>` picks a tab from `status`; the default is the first chart tab.

**Output:** `layout_id`, `symbol`, `interval`, `url`, `tab_id`. Symbol and interval are read from the page and can be empty if TradingView changes its layout; the URL is always correct.

---

### screenshot

```bash
opencli tradingview screenshot --output ~/charts/nvda.png
```

`--tab <id>` as above; `--output` defaults to `~/tradingview-<timestamp>.png`. **Output:** `path`, `bytes`, `tab_id`

---

## Limitations

- **macOS only.** `launch` relies on `open -a TradingView --args`.
- **Logged-in app required.** Data and delays match the user's subscription.
- **Read-only.** Write endpoints for watchlists and alerts are not exposed; changes go through the TradingView UI.
