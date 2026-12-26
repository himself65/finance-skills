---
name: finance-sentiment
description: >
  Fetch normalized stock sentiment across Reddit, X.com, financial news, and
  Polymarket from the Adanos Finance API: buzz score, bullish percentage, mention or
  trade counts, and trend. Use this skill whenever the user asks how much a stock is
  being discussed or how hot it is on social platforms, which stocks are trending
  there, how many Reddit mentions or Polymarket bets a company has, whether Reddit, X,
  and news agree, or wants to compare stock buzz and sentiment across tickers.
  Read-only: it never places trades or modifies anything.
---

# Finance Sentiment Skill

If your host has not already executed the shell probes below (for example, in Codex), run the commands inside the `!` wrappers with its shell tool before choosing a setup path. Use the actual output; if shell access is unavailable, report that limitation.

Fetches structured stock sentiment from the Adanos Finance API.

This skill is read-only. It answers with normalized signals; to read the posts themselves, use the social reader skills.

---

## Step 1: Ensure the API Key Is Available

**Current environment status:**

```bash
!`[ -n "$ADANOS_API_KEY" ] && echo "ADANOS_API_KEY_SET" || echo "ADANOS_API_KEY_MISSING"`
```

If `ADANOS_API_KEY_MISSING`, ask the user to get a key at https://adanos.com/register (there is a free plan) and set:

```bash
export ADANOS_API_KEY="sk_live_..."
```

Send the key in the `X-API-Key` header on every request. The base URL is `https://api.adanos.com` (`api.adanos.org` is the legacy domain).

The free plan allows 250 requests a month and 30 days of history (checked 2026-12), so batch tickers instead of calling once per ticker.

---

## Step 2: Identify What the User Needs

Replace `{source}` with `reddit`, `x`, `news`, or `polymarket`.

| User Request | Endpoint | Fields that answer it |
|---|---|---|
| How much is TSLA discussed, or how hot is it, on one platform | `/{source}/stocks/v1/compare` | `mentions`, `buzz_score`, `bullish_pct`, `trend` |
| How many Polymarket bets are active on Microsoft | `/polymarket/stocks/v1/compare` | `current_market_count` (open markets), `trade_count` (trades in the period) |
| Compare AMD vs NVDA | compare, once per requested source | Up to 10 tickers per request |
| Do Reddit and X agree on META; full snapshot for one ticker | compare on each source | `bullish_pct`, `buzz_score`, `trend` side by side |
| What is trending, which stocks are hottest | `/{source}/stocks/v1/trending?limit=20` | Returns today only unless `from` is set |
| Deeper breakdown of one ticker | `/{source}/stocks/v1/stock/{ticker}` | Daily trend, top mentions or markets |

Default period: the last 7 UTC days, which is what compare and stock detail return when no dates are sent. For another window send `from` and `to` (`YYYY-MM-DD`, UTC, inclusive). The old `days` parameter is deprecated.

---

## Step 3: Execute the Request

```bash
# One source, one or more tickers
curl -s "https://api.adanos.com/reddit/stocks/v1/compare?tickers=AMD,NVDA,META" \
  -H "X-API-Key: $ADANOS_API_KEY"

# Cross-source snapshot
for src in reddit x news polymarket; do
  echo "== $src"
  curl -s "https://api.adanos.com/$src/stocks/v1/compare?tickers=TSLA" -H "X-API-Key: $ADANOS_API_KEY"
  echo
done
```

Compare returns `{"period_days": 7, "stocks": [ ... ]}` with one row per ticker, highest buzz first.

### Reading the data correctly

- **`trend` is the direction of activity, not of price or sentiment.** It compares the newest 3 UTC days with the 3 before, whatever the period. A falling trend with a high `bullish_pct` means less talk, not bearish talk.
- **`buzz_score` measures attention only**, from 0 to 100. Scores use different inputs per platform, so rank tickers within a source rather than treating 60 on X and 60 on News as equal.
- **Send tickers without `$`.** `$TSLA` and unknown tickers come back as a zero row, not an error. Report a row with zero mentions, or a `null` `trend` or `sentiment_score`, as "no data", not as neutral or bearish.
- **`bullish_pct` and `bearish_pct` can add up to less than 100** because neutral mentions count in the total. On few mentions the percentages are noise; show the count next to them.
- **On Polymarket the percentages come from market prices**, not opinions, and `total_liquidity` is a sum of daily balances over the period, not current liquidity.
- **Today's values are partial** until the UTC day ends.

Errors are JSON with a `detail` field: 401 bad key, 403 period too old for the plan, 429 rate limit or monthly quota (`detail` says which; do not retry a monthly one).

---

## Step 4: Present the Results

For one source, give buzz, bullish %, mentions (trades on Polymarket), and trend, with the period.

For several sources on one ticker, show one row or block per source, then say whether they are aligned bullish, aligned bearish, or mixed.

For several tickers, rank by the metric the user asked about, `buzz_score` by default, and point out large gaps in `bullish_pct` or `trend`.

Name Adanos as the source. These are research signals; do not turn them into trading instructions.

---

## Reference Files

- `references/api_reference.md` - full compare fields per source, other endpoints, and limits. Read it when you need a field or endpoint not covered above.
