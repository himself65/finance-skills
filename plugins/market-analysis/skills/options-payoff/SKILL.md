---
name: options-payoff
description: >
  Render an interactive options payoff chart — expiry P&L plus Black-Scholes theoretical
  value — with sliders for strikes, premium, IV, DTE, and spot. Use this skill whenever
  the user describes or shares an options position or strategy and wants to see how it
  makes or loses money: vertical, calendar, diagonal, or ratio spreads, butterflies,
  condors and iron condors, straddles, strangles, covered calls, protective or naked
  puts, or any multi-leg structure. This includes pasted strikes, premiums, and
  expiries, requests like "show me the payoff" or "draw the P&L curve", and broker
  screenshots (IBKR, TastyTrade, Robinhood). Use it even when details are partial —
  defaults fill the gaps.
---

# Options Payoff Curve Skill

If your host has not already executed the shell probes below (for example, in Codex), run the commands inside the `!` wrappers with its shell tool before choosing a setup path. Use the actual output; if shell access is unavailable, report that limitation.

Produces an interactive chart with the P&L at expiry (dashed gray), the Black-Scholes P&L now (solid blue), sliders for every input, and live max profit, max loss, breakeven, and P&L at spot. The math and controls are already written and tested in `assets/payoff-widget.html`; the work is mapping the position onto its `P` object correctly.

---

## Step 1: Extract the Position

| Field | Where to find it | Default if missing |
|---|---|---|
| Underlying | Ticker symbol | SPX |
| Legs | Leg table or description: call/put, long/short, ratio, strike, expiry | Nearest listed-looking strikes to spot |
| Entry price | Net filled or average price per share | `null`: the widget uses the model value at current spot, so P&L now starts at 0. Say it is an estimate |
| Quantity | Position size | 1 |
| Multiplier | Contract spec | 100 (US equity options and SPX) |
| Expiry | Date in title, converted to days from today | 30 DTE |
| Spot | Current underlying price shown | Live quote; middle strike only if no quote is available |
| IV | Greeks panel | Solve it from the option's current price with `impliedVol()` in the widget's engine; else 20% for an index, and say it is assumed |
| Risk-free rate | — | 13-week T-bill from the probe; else 4.3% (T-bill yield on 2026-12-24) |

**Spot for screenshots**: broker screenshots often omit the underlying's price or show it far from the strikes, so don't read it off the strike labels. Use the price shown, else a live quote (the probe below for SPX, yfinance for other underlyings). If you fall back to the middle strike, tell the user.

**Current SPX and T-bill yield (last close or live):**
```
!`python3 -c "exec('try:\n import yfinance as yf\n for n,t in ((\'SPX\',\'^GSPC\'),(\'13-week T-bill %\',\'^IRX\')):\n  h=yf.Ticker(t).history(period=\'5d\').Close\n  print(n, round(h.iloc[-1],2), h.index[-1].date())\nexcept Exception:\n print(\'QUOTES_UNAVAILABLE\')')" 2>/dev/null || echo "QUOTES_UNAVAILABLE"`
```

---

## Step 2: Map the Legs

Express every strategy as a list of legs; there is no separate formula per strategy. Read `references/strategies.md` for the leg table, sign conventions, and the checks that catch a wrong mapping.

---

## Step 3: Fill In and Render the Widget

Copy `assets/payoff-widget.html` and change only the `P` object:

```js
const P = {
  spot: 100, rate: 4.3, mult: 100, qty: 1,
  entry: 5.10,                    // per share: debit positive, credit negative, null = model value
  stock: 0, basis: 0,             // stock: 1 = long 100 shares per contract, -1 = short
  strikes: [95, 105],
  expiries: [{ dte: 30, iv: 20 }],   // nearest first; one entry per expiry
  legs: [
    { type: 'call', qty: 1, k: 0, e: 0 },    // k and e index into strikes and expiries
    { type: 'call', qty: -1, k: 1, e: 0 }
  ]
};
```

- With `visualize:show_widget` available, call `visualize:read_me` with modules `["chart", "interactive"]` first, then pass the file's contents as `widget_code`. The file is a fragment, so it needs no `<html>` wrapper there.
- With another inline visualization tool, use that tool's documented interface.
- Otherwise save the filled-in file as `.html` in the workspace, open it in a browser when one is available to confirm it draws, and return a clickable file link. It loads Chart.js from cdnjs, so it needs network access.

Keep the engine block between `ENGINE START` and `ENGINE END` as is. It handles all legs, including T = 0 and later expiries. Slider ranges widen themselves for IV above 80% and DTE above 90.

---

## Step 4: Respond to the User

After rendering, briefly cover:
1. The strategy detected and how each leg was mapped, plus any input that was assumed (spot, IV, entry)
2. Max profit, max loss, and breakevens at the entered settings, as computed by the widget or by running its engine in node, not by hand
3. One useful observation about this position, such as distance from spot to breakeven relative to time left

State the model limits that apply: European exercise, no dividends, and one IV per expiry (no skew), so the "now" curve is approximate for American options, dividend payers, and wide spreads. For a calendar or diagonal, max profit and breakevens depend on the later leg's IV. This is a payoff illustration, not trading advice.

---

## Reference Files

- `assets/payoff-widget.html` — complete widget: Black-Scholes engine, stats, sliders, Chart.js chart
- `references/strategies.md` — leg table for each strategy, sign conventions, max profit/loss checks, edge cases
