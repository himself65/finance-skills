# ETF Premium/Discount Reference

Contents: creation/redemption mechanics · yfinance fields and limits · typical ranges by category · ETF universe for screening · historical premium sources

---

## How ETF Premiums and Discounts Work

### The Creation/Redemption Mechanism

ETFs maintain price alignment with NAV through authorized participants (APs) — large institutional players (banks, broker-dealers) who can:

1. **Create shares**: Buy the underlying basket of securities, deliver them to the ETF issuer, and receive new ETF shares. This increases supply and pushes the price down toward NAV.
2. **Redeem shares**: Return ETF shares to the issuer and receive the underlying basket. This reduces supply and pushes the price up toward NAV.

This arbitrage mechanism keeps most liquid ETFs within a few basis points of NAV. When it breaks down — due to illiquidity, market stress, or structural constraints — premiums and discounts appear.

### Why the Mechanism Can Fail

| Cause | Effect | ETF Types Affected |
|---|---|---|
| Underlying market closed | Price reflects expectations, NAV is stale | International (EEM, VWO, KWEB) |
| Underlying assets illiquid | APs can't efficiently create/redeem | Bond (HYG, JNK, EMB), Small-cap |
| Market stress / volatility | APs widen spreads or step back | All types, especially credit |
| Creations suspended or capped | New supply stops, premium builds | Futures-based and single-country funds at position or quota limits |
| Retail demand surge | Buying pressure exceeds AP capacity | Thematic, new launches |

Futures roll cost (contango) and daily leverage reset are **not** on this list: both are already inside NAV. They explain underperformance against spot or against the index multiple, not a premium or discount.

---

## Data Source: yfinance

### Key Fields

| Field | Description | Notes |
|---|---|---|
| `navPrice` | Most recent official NAV per share | Struck once a day, published after the close; no date field |
| `regularMarketPrice` | Current/last trading price | Time is in `regularMarketTime`; at early closes it predates the NAV |
| `regularMarketPreviousClose` | Prior day closing price | Pair with `navPrice` while the market is open |
| `^<TICKER>-IV` (separate symbol) | Indicative intraday NAV | 5-minute history available; coverage is partial |
| `totalAssets` | Total fund AUM in dollars | Not per-share |
| `netExpenseRatio` | Annual expense ratio (percent) | e.g., 0.03 = 0.03% |
| `ytdReturn` | Year-to-date return (percent) | e.g., 8.33 = 8.33% |
| `category` | Morningstar category | e.g., "Intermediate Core Bond", "Greater China Region" |
| `fundFamily` | ETF issuer | e.g., "iShares", "Vanguard" |
| `quoteType` | Security type | Must be "ETF" |
| `bid` / `ask` | Current bid and ask prices | Only valid while `marketState` is `REGULAR` |
| `averageVolume` | Average daily volume | Liquidity indicator |
| `yield` | Distribution yield (decimal) | e.g., 0.039 = 3.9% |

### Limitations

- **No historical NAV**: yfinance only provides the most recent `navPrice`. The `^<TICKER>-IV` symbols give a few days of intraday indicative NAV, but no long daily history.
- **NAV timing**: The `navPrice` reflects end-of-day calculation. During trading hours, the market price moves but NAV is static until the next calculation.
- **Not all tickers**: Some very new or obscure ETFs may not have `navPrice` populated.

---

## Category-Specific Benchmarks

Rough ranges for a synchronized price/NAV pair in calm markets. They are rules of thumb, not published statistics; prefer the fund's own premium history (last section) when the call matters.

| Category | Typical range | Why |
|---|---|---|
| US large-cap equity (SPY, QQQ, VOO) | ±0.05% | Tight arbitrage |
| US mid/small-cap (IWM, IJR) | ±0.10% | Less liquid underlying stocks |
| Investment-grade bonds (AGG, BND, LQD) | ±0.30% | Bonds trade by dealer quote; NAV at bid favors small premiums |
| High yield (HYG, JNK, USHY) | ±0.50% | Same, with wider bond spreads |
| EM bonds (EMB) | ±1.0% | Illiquid underlyings and time zones |
| International equity (EFA, EEM, VWO) | ±0.50% | NAV uses home-market closes |
| China/single-country (KWEB, FXI, INDA) | ±1.0% | Same, plus larger overnight news |
| Physical metals (GLD, SLV, IAU) | ±0.50% | NAV can be struck at a London benchmark time |
| Futures-based commodity (USO, UNG) | ±0.50% | Futures settle before the 4 pm ET close |
| Spot crypto (IBIT, FBTC) | ±0.30% | In-kind creations allowed since July 2025 |
| Leveraged/inverse (TQQQ, SQQQ) | ±0.30% | Timing differences are multiplied by the leverage |
| Active/income (ARKK, JEPI) | ±0.20% | Liquid US underlyings |

### Stress Scenarios

In March 2020 investment-grade bond ETFs traded far below NAV: LQD closed at a 5.0% discount on March 12, and AGG and BND were 4.4% and 6.2% below on March 16. NAVs lagged the market, so part of each discount was the ETF pricing the bonds first (BIS Bulletin 6, 2020).

---

## Common ETF Universe for Screening

### Tier 1: Core Liquid ETFs (good for baseline comparison)

```
SPY, QQQ, IVV, VOO, VTI, DIA, IWM
AGG, BND, TLT, HYG, LQD
EFA, EEM, VWO
GLD, SLV
```

### Tier 2: Category Leaders (all tickers traded as of 2026-12-24)

```
# Bond
VCIT, VCSH, BNDX, EMB, JNK, MUB, TIP, GOVT, SHY, IEF

# International
IEMG, KWEB, FXI, INDA, VEA, MCHI, EWZ, EWJ

# Commodity
USO, UNG, DBC, IAU, PDBC, GSG, WEAT, CORN

# Crypto
IBIT, BITO, FBTC, ETHA, ARKB, GBTC

# Leveraged/Inverse
TQQQ, SQQQ, SPXU, UPRO, JNUG, JDST, SOXL, SOXS

# Sector
XLF, XLE, XLK, XLV, XLI, XLP, XLU, XLRE, XLC, XLB, XLY

# Sector - Semis/Tech
SOXX, SMH, IGV, XSD

# Sector - Healthcare
XBI, IBB, IHI

# Income / Dividend
JEPI, JEPQ, SCHD, VYM, DVY, DIVO, HDV, QYLD

# Thematic / Active
ARKK, ARKW, ARKG, HACK, CLOU, WCLD, BUG, BOTZ, ROBO, LIT, TAN, ICLN
```

For peer groups by category, use `CATEGORY_PEERS` in `SKILL.md`.

---

## Historical Context (Cannot Be Computed from yfinance Alone)

For historical premium/discount analysis, users would need:
- **ETF issuer websites**: iShares, Vanguard, SPDR publish historical premium/discount data for their funds
- **Bloomberg Terminal**: Gold standard for historical NAV time series
- **SSGA website**: Publishes daily premium/discount history with downloadable Excel files for SPDR ETFs
