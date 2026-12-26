# Finance-Relevant opencli Adapters

Checked against opencli 2.2.0 (December 2026). This covers what the command help does not tell you; run `opencli <site> --help` for the full command list. "HTTP" needs no browser; "Chrome" needs the Browser Bridge.

Contents: US and global markets · China markets · Crypto · Communities · Long-form and research

---

## US and global markets

| Site | Commands | Access | Notes |
|---|---|---|---|
| `yahoo-finance` | `quote SYMBOL` | Chrome | One quote. Prefer the `yfinance-data` skill |
| `barchart` | `quote`, `options`, `greeks` (each takes SYMBOL) | Chrome | `options` returns calls unless you pass `--type Put` |
| `barchart` | `flow` | Chrome | Market-wide unusual options activity. It takes no symbol: filter the rows yourself, with a higher `--limit` |
| `bloomberg` | `main`, `markets`, `economics`, `industries`, `tech`, `politics`, `crypto`, `opinions` | HTTP | RSS headlines and summaries. Default `--limit` is 1, max 20 |
| `bloomberg` | `news LINK` | Chrome | Full text of one article, subject to the user's subscription |
| `reuters` | `search QUERY`, `article-detail URL` | Chrome | Search, then the article body |

**`sinafinance stock` mislabels US quotes.** For US tickers in 2.2.0, `Open` holds the day's high, and `High` / `Low` hold the 52-week high and low (checked on AAPL against Yahoo, 2026-12-24). `Price`, `Change`, `Volume`, and `MarketCap` are right. Take US open, high, and low from another source, such as `eastmoney quote AAPL`.

---

## China markets

### `eastmoney` (东方财富)

All HTTP except `hot-rank`, which uses Chrome.

| Command | Purpose |
|---|---|
| `quote SYMBOLS` | Quotes for A-shares, HK, and US |
| `kline SYMBOL` | OHLCV. `--period`, and `--adjust` (default `forward`, so past prices are split- and dividend-adjusted) |
| `holders SYMBOL` | Top 10 float holders |
| `rank`, `sectors`, `etf`, `index-board`, `convertible` | Market-wide rankings |
| `money-flow` | Main-force net inflow **ranking** (`--range`); takes no symbol |
| `announcement` | Latest filings by exchange (`--market`); takes no symbol |
| `longhu` | 龙虎榜 disclosures; `--date YYYY-MM-DD`, default yesterday |
| `kuaixun` | 7x24 news flashes |
| `northbound` | Stock Connect minute series in 亿元. The exchanges stopped publishing real-time northbound buy and sell turnover in May 2024, so don't report this series as net foreign buying |

Symbols: A-shares are bare six digits (`600519`), HK is `hk00700` or `00700.HK` (a bare `00700` is rejected), US is `AAPL` for Nasdaq and `JPM.N` for NYSE. `volume` is in lots (手, 100 shares) for A-shares but in shares for HK and US; `turnover` is in the listing currency.

### `xueqiu` (雪球)

All Chrome, with a login.

| Command | Purpose |
|---|---|
| `stock SYMBOL`, `kline SYMBOL`, `earnings-date SYMBOL` | Quote, history, report dates |
| `comments SYMBOL` | Discussion of one stock |
| `hot-stock`, `hot`, `search QUERY` | Popular stocks, popular posts, symbol lookup |

`watchlist`, `groups`, `feed`, `fund-snapshot`, and `fund-holdings` return the **user's own** watchlist, followed accounts, and Danjuan fund holdings, not market data; run them only when asked.

Symbols: `SH600519`, `SZ002594`, `00700` (HK, no prefix), `AAPL`.

### Others

| Site | Commands | Access |
|---|---|---|
| `sinafinance` | `news`, `rolling-news` | HTTP |
| `ths` | `hot-rank` (retail attention) | HTTP |
| `tdx` | `hot-rank` (retail attention) | Chrome |
| `36kr` | `news` | HTTP |
| `gov-policy`, `gov-law` | `search`, `recent` | Chrome |

---

## Crypto

| Site | Commands | Access |
|---|---|---|
| `coingecko` | `top`, `coin ID`, `global`, `trending`, `categories`, `derivatives` | HTTP |
| `binance` | `price SYMBOL`, `klines SYMBOL`, `depth SYMBOL`, `gainers`, `losers`, `top` | HTTP |
| `defillama` | `protocols`, `protocol` | HTTP |

CoinGecko's `coin` takes its own ID (`bitcoin`), not the ticker; Binance takes a pair (`BTCUSDT`).

---

## Communities

| Site | Commands | Access |
|---|---|---|
| `reddit` | `subreddit NAME`, `hot`, `popular`, `search QUERY`, `read POST_ID`, `user-posts NAME` | Chrome |
| `hackernews` | `top`, `best`, `new`, `search QUERY`, `read ID` | HTTP |
| `bluesky` | `user HANDLE`, `thread URI`, `trending`; `search` finds accounts, not posts | HTTP |
| `weibo`, `zhihu`, `xiaohongshu`, `bilibili`, `jike` | `search QUERY` and more | Chrome |

`reddit subreddit` takes the name without `r/`. `--time day` applies only with `--sort top` or `controversial`. `reddit search --subreddit wallstreetbets` limits a search to one community.

---

## Long-form and research

| Site | Commands | Access |
|---|---|---|
| `substack` | `search QUERY` (HTTP), `publication URL` (Chrome) | Mixed |
| `arxiv` | `search`, `paper ID`, `recent CATEGORY`, `since CATEGORY` (e.g. `q-fin.PR`) | HTTP |
| `openalex`, `semanticscholar` | `search` (Semantic Scholar often returns 429 without an API key; try `openalex` first) | HTTP |
| `google-scholar` | `search` | Chrome |
| `apple-podcasts` | `search`, `episodes ID`, `top` | HTTP |
| `youtube` | `search`, `transcript URL`, `channel-videos ID` | Chrome |
| `weixin` | `search QUERY`, `download` (saves the article to disk) | Chrome |
| `web` | `read --url URL` | Chrome |
