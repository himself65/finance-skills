---
name: earnings-recap
description: >
  Analyze a company's most recent (or a specified past) earnings report from Yahoo
  Finance data (yfinance): actual vs estimated EPS, surprise size, revenue and margin
  trends, and the stock's price reaction. Use this skill whenever the user asks how
  earnings went — beat or miss, earnings surprise, quarterly results, the
  post-earnings move, or an earnings call recap — including casual references to a
  past report such as "AMZN reported last night" or "how did they do". For an
  upcoming report, use earnings-preview.
---

# Earnings Recap Skill

If your host has not already executed the shell probes below (for example, in Codex), run the commands inside the `!` wrappers with its shell tool before choosing a setup path. Use the actual output; if shell access is unavailable, report that limitation.

Generates a post-earnings analysis using Yahoo Finance data via [yfinance](https://github.com/ranaroussi/yfinance). Covers the actual vs estimated numbers, surprise magnitude, stock price reaction, and financial context — a complete picture of what happened.

**Important**: Data is for research and educational purposes only. Not financial advice. yfinance is not affiliated with Yahoo, Inc.

---

## Step 1: Ensure yfinance Is Available

**Current environment status:**

```
!`python3 -c "exec('try:\n import yfinance\n print(\'yfinance \' + yfinance.__version__ + \' installed\')\nexcept Exception:\n print(\'YFINANCE_NOT_INSTALLED\')')"`
```

If `YFINANCE_NOT_INSTALLED`, install it. If the version is older than 1.8.0, run the same command: earlier releases lack the EPS basis (`methodology`) that Step 2 relies on.

```bash
python3 -m pip install -q -U yfinance
```

If pip refuses with `externally-managed-environment` (Homebrew and most Linux system Pythons), use a virtual environment and run the scripts with its Python:

```bash
python3 -m venv "${TMPDIR:-/tmp}/yfinance-venv"
"${TMPDIR:-/tmp}/yfinance-venv/bin/pip" install -q -U yfinance
```

---

## Step 2: Identify the Ticker and Gather Data

Extract the ticker from the user's request. Fetch all relevant post-earnings data in one script.

```python
import yfinance as yf
import pandas as pd

ticker = yf.Ticker("AAPL")  # replace with actual ticker

# --- Earnings results ---
earnings_dates = ticker.get_earnings_dates(limit=12)  # report timestamps, newest first; None for funds
earnings_hist = ticker.earnings_history               # last 4 quarters, indexed by fiscal quarter-end, oldest first

# --- Financial statements (about five quarters, newest first) ---
quarterly_income = ticker.quarterly_income_stmt
quarterly_cashflow = ticker.quarterly_cashflow
quarterly_balance = ticker.quarterly_balance_sheet

# --- Context ---
info = ticker.info
news = ticker.news
recommendations = ticker.recommendations
```

### What to extract

| Data Source | Key Fields | Purpose |
|---|---|---|
| `get_earnings_dates()` | Earnings Date, EPS Estimate, Reported EPS, Surprise(%) | Which report, when, and the beat/miss |
| `earnings_history` | epsEstimate, epsActual, epsDifference, surprisePercent, methodology | Last four quarters' results by fiscal quarter |
| `quarterly_income_stmt` | `Total Revenue`, `Gross Profit`, `Operating Income`, `Net Income`, `Diluted EPS` rows | Actual financials (banks and insurers lack the gross and operating rows) |
| `history()` | Daily closes around each report | Stock price reaction |
| `info` | currentPrice, marketCap, forwardPE | Current context |
| `news` | `content.title`, `content.pubDate` | Earnings-related news |

---

## Step 3: Find the Report and Measure the Reaction

`earnings_history` is indexed by fiscal quarter-end, not by announcement date, so take report timing from `get_earnings_dates()`: the most recent report is the newest row with a `Reported EPS`. The timestamp, converted to the exchange's timezone, sets the reaction window. For an older quarter, raise `i` (and `limit` above if needed).

```python
# Regular-session close, local time, for exchanges that don't close at 16:00
CLOSE_HOUR = {"Asia/Tokyo": 15.5, "Asia/Seoul": 15.5, "Asia/Kolkata": 15.5, "Asia/Shanghai": 15,
              "Asia/Taipei": 13.5, "Europe/London": 16.5, "Europe/Paris": 17.5, "Europe/Berlin": 17.5,
              "Europe/Amsterdam": 17.5, "Europe/Zurich": 17.5, "Europe/Madrid": 17.5, "Europe/Rome": 17.5,
              "Europe/Stockholm": 17.5}

def earnings_reaction(closes, report_ts):
    """% move from the last close before the report to the first close after it."""
    tz = closes.index.tz
    close_hour = CLOSE_HOUR.get(str(tz), 16)
    ts, now = report_ts.tz_convert(tz), pd.Timestamp.now(tz=tz)
    days, d = closes.index.date, ts.date()
    if ts.hour + ts.minute / 60 >= close_hour:  # after the close: report-day close -> next close
        pre, post = closes[days <= d], closes[days > d]
    else:                                       # before the open or intraday: prior close -> report-day close
        pre, post = closes[days < d], closes[days >= d]
    if pre.empty or post.empty:
        return None                             # no session since the report
    if post.index[0].date() == now.date() and now.hour + now.minute / 60 < close_hour:
        return None                             # that bar is a live price, not a close
    return (post.iloc[0] / pre.iloc[-1] - 1) * 100

reported = earnings_dates[earnings_dates["Reported EPS"].notna()]
i = 0  # 0 = latest report; raise it for an older quarter
window = reported.index[i:i + 5]  # the report plus the four before it
closes = ticker.history(start=(window[-1] - pd.Timedelta(days=10)).date())["Close"].dropna()

moves = [earnings_reaction(closes, ts) for ts in window]
reaction_pct = moves[0]
avg_abs_move = pd.Series([abs(m) for m in moves[1:] if m is not None]).mean()

# Freshness: has Yahoo loaded this report, and its financial statements?
now = pd.Timestamp.now(tz="America/New_York")
eps_pending = earnings_dates[(earnings_dates.index > reported.index[0]) & (earnings_dates.index < now)]
has_quarters = not quarterly_income.empty and not earnings_hist.empty   # half-yearly reporters (NESN.SW) can have none
statement_quarter = quarterly_income.columns[0] if has_quarters else None
statements_lag = (earnings_hist.index[-1] - statement_quarter).days > 45 if has_quarters else None
```

Act on what the checks return:

- `eps_pending` is not empty: a report date has passed but Yahoo has no result yet. If that is the report the user means, say so and take the figures from the company's press release if you have web access; don't present the prior quarter as the new one.
- `statements_lag` is true: Yahoo has the new EPS but not the new statements, which can take days to weeks. `quarterly_income` column 0 is then the previous quarter. Take the new quarter's revenue and margins from the press release if you can; otherwise label the statement figures with `statement_quarter` and say the new ones are pending.
- `statements_lag` is `None`: Yahoo has no quarterly statements or no EPS history. Use `ticker.income_stmt` (annual) for revenue and margins and label it as annual.
- `reaction_pct` is `None`: the reaction session hasn't closed yet; say so. An intraday `history(period="1d", interval="5m", prepost=True)` call shows the move so far if the user wants it.

---

## Step 4: Build the Earnings Recap

Cover these areas, leading with the result:

1. **Headline result** — EPS actual vs estimate with the surprise %, revenue with year-over-year growth, and the stock's reaction.
2. **Estimates vs actuals** — EPS estimate, actual, and surprise ($ and %) for the quarter in question, with the basis from `methodology` (GAAP or normalized; the default differs by company). Statement EPS is always GAAP, so don't set it against a normalized estimate.
3. **Quarterly trends** — revenue, gross margin, operating margin, and EPS for the recent quarters, with margins computed from the statements (gross profit / revenue, operating income / revenue; net margin for a bank). yfinance usually returns about five quarters, so year-over-year growth is available for the latest quarter only; match the year-ago column by date, as in the reference file, and show sequential change for the others rather than inventing a comparison.
4. **Price reaction** — the move in the reaction session, how it compares with the stock's average absolute earnings move over the prior four reports, and whether the stock has since held, given back, or extended the move.
5. **What changed** — margin direction vs the prior quarter, any shift in the revenue growth trajectory, how this surprise compares with the company's usual pattern, and current analyst sentiment if available.

---

## Step 5: Respond to the User

Open with the headline — which quarter, when it was reported, the beat or miss, revenue growth, and the reaction — then the supporting tables. Say what matters: whether this was a meaningful beat or a low bar cleared, and whether the trend is improving or deteriorating. Keep it factual and leave out investment recommendations.

Include the caveats that apply: Yahoo Finance data doesn't capture everything from the call (guidance, segment detail), revenue is compared year over year from the statements rather than against a revenue consensus, the price reaction can reflect a broader market move that day, and this is not financial advice.

---

## Reference Files

- `references/api_reference.md` — Return shapes, margin and year-over-year code, and EPS-basis details

Read it before computing margins or growth.
