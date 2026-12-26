---
name: stock-correlation
description: >
  Analyze how stocks move together using Yahoo Finance price history (yfinance): find
  correlated peers for a ticker, measure correlation, beta, and spread between
  specific tickers, cluster a group into a correlation matrix, and track rolling or
  regime-dependent correlation. Use this skill whenever the user asks what moves with
  a stock, what else drops when it drops, related tickers or sympathy plays, sector or
  supply-chain peers, pair trading or hedging pairs, beta or relative performance,
  correlation matrices, co-movement, or rolling/realized correlation — including
  well-known pairs like AMD/NVDA, GOOGL/AVGO, or LITE/COHR. With a single ticker,
  assume the user wants its correlated peers.
---

# Stock Correlation Analysis Skill

If your host has not already executed the shell probes below (for example, in Codex), run the commands inside the `!` wrappers with its shell tool before choosing a setup path. Use the actual output; if shell access is unavailable, report that limitation.

Finds and analyzes correlated stocks using historical price data from Yahoo Finance via [yfinance](https://github.com/ranaroussi/yfinance). Routes to specialized sub-skills based on user intent.

**Important**: This is for research and educational purposes only. Not financial advice. yfinance is not affiliated with Yahoo, Inc.

---

## Step 1: Ensure Dependencies Are Available

**Current environment status:**

```
!`python3 -c "exec('try:\n import yfinance, pandas, numpy\n print(f\'yfinance={yfinance.__version__} pandas={pandas.__version__} numpy={numpy.__version__}\')\nexcept Exception:\n print(\'DEPS_MISSING\')')"`
```

If `DEPS_MISSING`, install required packages before running any code:

```python
import subprocess, sys
subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", "yfinance", "pandas", "numpy"])
```

If pip refuses with `externally-managed-environment` (Homebrew and most Linux system Pythons), create a virtual environment with `python3 -m venv`, install there, and run the scripts with its Python.

If all dependencies are already installed, skip the install step and proceed directly.

---

## Step 2: Route to the Correct Sub-Skill

Classify the user's request and jump to the matching sub-skill section below.

| User Request | Route To | Examples |
|---|---|---|
| Single ticker, wants to find related stocks | **Sub-Skill A: Co-movement Discovery** | "what correlates with NVDA", "find stocks related to AMD", "sympathy plays for TSLA" |
| Two or more specific tickers, wants relationship details | **Sub-Skill B: Return Correlation** | "correlation between AMD and NVDA", "how do LITE and COHR move together", "compare AAPL vs MSFT" |
| Group of tickers, wants structure/grouping | **Sub-Skill C: Sector Clustering** | "correlation matrix for FAANG", "cluster these semiconductor stocks", "sector peers for AMD" |
| Wants time-varying or conditional correlation | **Sub-Skill D: Realized Correlation** | "rolling correlation AMD NVDA", "when NVDA drops what else drops", "how has correlation changed" |

If ambiguous, default to **Sub-Skill A** (Co-movement Discovery) for single tickers, or **Sub-Skill B** (Return Correlation) for two tickers.

### Defaults for all sub-skills

| Parameter | Default |
|---|---|
| Lookback period | `1y` (1 year) |
| Data interval | `1d` (daily) |
| Correlation method | Pearson |
| Minimum correlation threshold | 0.60 |
| Number of results | Top 10 |
| Return type | Daily log returns |
| Rolling window | 60 trading days |

---

## Sub-Skill A: Co-movement Discovery

**Goal**: Given a single ticker, find stocks that move with it.

### A1: Build the peer universe

You need roughly 15-40 candidates. Build the universe at runtime rather than from memory, because listings change. Read `references/sector_universes.md` for the code. The approach:

1. **Screen the target's industry** with `yf.screen()` + `yf.EquityQuery`
2. **Broaden to the sector** if that returns fewer than 10 peers
3. **Add adjacent industries** — read the target's `longBusinessSummary` and add 1-2 related industries, plus suppliers and customers you know of. Yahoo's industries split obvious pairs, so this step matters most for supply-chain questions
4. **Combine, deduplicate, remove the target**

### A2: Compute correlations

```python
import yfinance as yf
import pandas as pd
import numpy as np

def log_returns(tickers, period="1y", min_obs=60):
    """Daily log returns, plus the tickers dropped for short history."""
    tickers = list(dict.fromkeys(tickers))
    closes = yf.download(tickers, period=period, auto_adjust=True, progress=False)["Close"]
    counts = closes.count()
    dropped = {t: int(counts.get(t, 0)) for t in tickers if counts.get(t, 0) < min_obs + 1}
    closes = closes.drop(columns=[t for t in dropped if t in closes])
    # No dropna() across columns: one recent IPO would shorten every other pair's history.
    return np.log(closes / closes.shift(1)).iloc[1:], dropped

def discover_comovement(target, peers, period="1y"):
    returns, dropped = log_returns([target] + list(peers), period)
    others = returns.drop(columns=target)
    down = returns[target] < -returns[target].std()   # target's bad days
    table = pd.DataFrame({
        "correlation": others.corrwith(returns[target]),
        "obs": others.notna().mul(returns[target].notna(), axis=0).sum(),
        "avg_move_on_target_down_days_pct": others[down].mean() * 100,
        "pct_of_down_days_also_down": (others[down] < 0).sum() / others[down].count() * 100,
    }).round(3)
    return table.sort_values("correlation", ascending=False), dropped, int(down.sum())
```

The last two columns answer "what else drops when it drops" directly; use them, with the number of down days, for that question.

### A3: Present results

Show a ranked table with company names (the screener results already include `shortName`). Values below are illustrative:

| Rank | Ticker | Company | Correlation | Why linked |
|---|---|---|---|---|
| 1 | AMD | Advanced Micro Devices | 0.82 | Same industry — GPU/CPU |
| 2 | AVGO | Broadcom | 0.78 | AI infrastructure peer |

Leave out other share classes of the target and of peers already listed (GOOG/GOOGL correlate near 1 by construction).

Include:
- Top 10 positively correlated stocks
- Any notable negatively correlated stocks (potential hedges)
- Brief explanation of **why** each might be linked (sector, supply chain, customer overlap)

---

## Sub-Skill B: Return Correlation

**Goal**: Deep-dive into the relationship between two (or a few) specific tickers.

### B1: Download and compute

Uses `log_returns` from A2.

```python
def return_correlation(a, b, period="1y"):
    """beta is b's move per unit move of a: pass the driver or benchmark as a."""
    r, dropped = log_returns([a, b], period)
    if dropped:
        return {"error": f"too little history: {dropped}"}
    r = r[[a, b]].dropna()
    corr, beta = r[a].corr(r[b]), r[a].cov(r[b]) / r[a].var()
    weekly = r.groupby(pd.Grouper(freq="W-FRI")).sum()
    roll = r[a].rolling(60).corr(r[b]).dropna()

    ratio = r[a].cumsum() - r[b].cumsum()             # log price ratio, up to a constant
    lag, chg = ratio.shift(1).iloc[1:], ratio.diff().iloc[1:]
    phi = lag.cov(chg) / lag.var()                    # < 0 means it tends to revert
    return {
        "correlation": round(corr, 4), "r_squared": round(corr**2, 4), "beta_b_on_a": round(beta, 4),
        "weekly_correlation": round(weekly[a].corr(weekly[b]), 4),
        "rolling60": {k: round(getattr(roll, k)(), 4) for k in ("mean", "std", "min", "max")},
        "ratio_z": round((ratio.iloc[-1] - ratio.mean()) / ratio.std(), 2),
        "ratio_half_life_days": round(-np.log(2) / np.log1p(phi), 1) if -1 < phi < 0 else None,
        "observations": len(r),
    }
```

### B2: Present results

Show a summary card (illustrative values):

| Metric | Value |
|---|---|
| Pearson Correlation | 0.82 |
| Beta (B vs A) | 1.15 |
| R-squared | 0.67 |
| Rolling Corr (60d avg) | 0.80 |
| Rolling Corr Range | [0.55, 0.94] |
| Rolling Corr Std Dev | 0.08 |
| Weekly Correlation | 0.84 |
| Price-ratio Z-Score (current) | +1.2 |
| Price-ratio Half-Life (days) | 25 |
| Observations | 250 |

Interpretation guide:
- **Correlation > 0.80**: Strong co-movement — these stocks are tightly linked
- **Correlation 0.50–0.80**: Moderate — shared sector drivers but independent factors too
- **Correlation < 0.50**: Weak — limited co-movement despite possible sector overlap
- **High rolling std**: Unstable relationship — correlation varies significantly over time
- **Price-ratio |Z| > 2**: The log price ratio is far from its average over the period. That suggests reversion only if the ratio actually reverts: high return correlation does not imply it, and two correlated stocks can drift apart for good. A half-life that is `None` or a large part of the lookback means trending, so do not present the pair as a mean-reversion candidate. A short half-life is a hint, not a test; for a real pairs study run a cointegration test on a longer window
- **Different trading hours** (a Tokyo or Seoul listing against a US one, or crypto against stocks): daily correlation is understated because the closes are hours apart. Lead with the weekly figure

---

## Sub-Skill C: Sector Clustering

**Goal**: Given a group of tickers, show the full correlation structure and identify clusters.

### C1: Build the correlation matrix

Uses `log_returns` from A2 and needs `scipy`.

```python
from scipy.cluster.hierarchy import linkage, leaves_list, fcluster
from scipy.spatial.distance import squareform

def sector_clustering(tickers, period="1y", min_corr=0.5):
    returns, dropped = log_returns(tickers, period)
    corr = returns.corr(min_periods=60)
    dist = (1 - corr).to_numpy(copy=True)             # copy: pandas 3 arrays are read-only
    dist = np.nan_to_num((dist + dist.T) / 2, nan=1.0)
    np.fill_diagonal(dist, 0)
    tree = linkage(squareform(dist), method="average")  # ward would need Euclidean distances
    order = [corr.columns[i] for i in leaves_list(tree)]
    labels = fcluster(tree, t=1 - min_corr, criterion="distance")
    clusters = pd.Series(labels, index=corr.columns).groupby(labels).groups
    return corr.loc[order, order], [list(v) for v in clusters.values()], dropped
```

`min_corr` is the average correlation at which groups stop merging; raise it when everything lands in one cluster (common within a sector). Without `scipy`, sort by average correlation instead.

### C2: Present results

1. **Full correlation matrix** — formatted as a table. For more than 8 tickers, show as a heatmap description or highlight only the strongest/weakest pairs.

2. **Identified clusters** — from the function's cluster list, with average intra-cluster correlation (illustrative):
   - Cluster 1: [NVDA, AMD, AVGO] — avg intra-correlation 0.82
   - Cluster 2: [AAPL, MSFT] — avg intra-correlation 0.75

3. **Outliers** — tickers with low average correlation to the group (potential diversifiers).

4. **Strongest pairs** — top 5 highest-correlation pairs in the matrix.

5. **Weakest pairs** — top 5 lowest/negative-correlation pairs (hedging candidates).

---

## Sub-Skill D: Realized Correlation

**Goal**: Show how correlation changes over time and under different market conditions.

### D1: Rolling correlation

Use a `2y` lookback here. Uses `log_returns` from A2.

```python
def realized_correlation(a, b, period="2y", windows=(20, 60, 120)):
    r, _ = log_returns([a, b], period)
    r = r[[a, b]].dropna()
    roll = pd.DataFrame({f"{w}d": r[a].rolling(w).corr(r[b]) for w in windows})
    summary = roll.agg(["mean", "min", "max", "std"]).T
    summary.insert(0, "current", roll.iloc[-1])
    return summary.round(3), r
```

### D2: Regime-conditional correlation

```python
def regime_correlation(r, a, b):
    """Correlation of a and b on subsets of days chosen by a's return."""
    x = r[a]
    regimes = {
        "All days": x.notna(), "Up days": x > 0, "Down days": x < 0,
        "Large moves (top 25%)": x.abs() > x.abs().quantile(0.75),
        "Small moves (bottom 25%)": x.abs() < x.abs().quantile(0.25),
        "Drops beyond 1 sd": x < -x.std(),
    }
    rows = {}
    for name, mask in regimes.items():
        s = r[mask]
        if len(s) < 20:
            continue
        c = s[a].corr(s[b])
        k = s[a].var() / x.var()
        rows[name] = {"raw": c, "adjusted": c / np.sqrt(c**2 + (1 - c**2) * k), "days": len(s),
                      f"avg_{b}_move_pct": s[b].mean() * 100, f"pct_{b}_down": (s[b] < 0).mean() * 100}
    return pd.DataFrame(rows).T.round(3)
```

Compare regimes on the `adjusted` column. Picking days by the size of `a`'s move changes the raw correlation even when nothing real changed: with a constant true correlation of 0.70, simulated raw values are 0.51 on down days, 0.86 on large moves, and 0.18 on small ones. The adjustment (Forbes and Rigobon, 2002) brings all of them back to 0.70. The correction is exact only for a linear relationship with constant residual variance, so treat small differences as noise.

### D3: Present results

1. **Rolling correlation summary table** (illustrative values):

| Window | Current | Mean | Min | Max | Std |
|---|---|---|---|---|---|
| 20-day | 0.88 | 0.76 | 0.32 | 0.95 | 0.12 |
| 60-day | 0.82 | 0.78 | 0.55 | 0.92 | 0.08 |
| 120-day | 0.80 | 0.79 | 0.68 | 0.88 | 0.05 |

2. **Regime correlation table** — raw, adjusted, days, and the other stock's average move and down frequency for each regime.

3. **Key insight**: Say whether the *adjusted* correlation is higher on down days or large drops than on all days. If only the raw figure rises, there is no evidence that the link tightens in sell-offs.

4. **Trend**: Is correlation trending higher or lower recently vs. its historical average?

---

## Step 3: Respond to the User

After running the appropriate sub-skill, present results clearly:

### Always include

- The **lookback period** and **data interval** used
- The **number of observations** (trading days)
- Any tickers **dropped due to insufficient data**, and any with a shorter history than the rest

### Always caveat

- **Correlation is not causation** — co-movement does not imply a causal link
- **Past correlation does not guarantee future correlation** — regimes shift
- **Short lookback windows** produce noisy estimates; longer windows smooth but may miss regime changes

Present the data and let the user draw conclusions; don't recommend specific trades.

---

## Reference Files

- `references/sector_universes.md` — Dynamic peer universe construction using yfinance Screener API
