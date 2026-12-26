# WACC, ERP, Risk-Free Rates & Sector Benchmarks

Reference values for cost-of-capital inputs. Prefer live values over snapshots and record the observation date for every rate.

Contents: freshness policy · risk-free rate · ERP · cost of debt · sector betas and costs of capital · size premium · terminal growth ceilings · reverse DCF cross-check

## Freshness policy

- Use a risk-free rate observed within the last five trading days.
- Use Damodaran's latest monthly US implied ERP and latest quarterly country-risk update.
- Use the latest annual industry beta and cost-of-capital tables, then relever beta to the subject company's target capital structure.
- Keep risk-free rate and ERP conventions consistent. If you subtract a sovereign default spread from the Treasury yield, add that spread to the US ERP as Damodaran specifies.
- Label every fallback with its as-of date. Never present a snapshot as current live data.

**Latest checked snapshot (December 1, 2026):** Damodaran's home page listed a 4.62% US implied ERP (trailing 12-month, adjusted payout: his headline series) against a 4.96% 10-year Treasury. `^TNX` closed at 5.03% on December 24, 2026. These are offline fallbacks only; refresh them at runtime.

Primary references: [monthly implied ERP](https://pages.stern.nyu.edu/~adamodar/New_Home_Page/home.htm), [default spreads by rating](https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/ratings.html), [country risk premiums](https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/ctryprem.html), [US industry betas](https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/Betas.html), and [US industry costs of capital](https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/wacc.html).

## Risk-Free Rate

Use the 10-year sovereign yield of the company's reporting currency.

| Market | Instrument | Preferred live source |
|---|---|---|
| US | 10Y Treasury | US Treasury or FRED `DGS10`; `^TNX` is a market-data fallback quoted in percent |
| UK | 10Y Gilt | Bank of England yield-curve data |
| Euro | 10Y AAA euro-area central-government spot rate | ECB yield-curve data |
| Japan | 10Y JGB | Bank of Japan or Japan Ministry of Finance |

**Live fetch:**
```python
import yfinance as yf
rf = yf.Ticker("^TNX").history(period="5d")["Close"].dropna().iloc[-1] / 100
```

**Offline US fallback:** `rf = 0.0496` (December 1, 2026). Flag it as stale and include the date.

## Equity Risk Premium (ERP)

Use Damodaran's monthly ERP update as the US anchor and his latest country-risk spreadsheet for other markets. Do not rely on an undated long-run average when an implied ERP is available.

| Market | Runtime method | Offline fallback |
|---|---|---|
| US | Latest monthly Damodaran implied ERP | 4.62% (December 1, 2026) |
| Mature market without added country risk | US ERP minus the contemporaneous US default spread | None; read both numbers from the same Damodaran update |
| Other countries | Mature-market ERP + latest country risk premium | Read the latest Damodaran country table; do not hardcode a regional bucket |

Adjust with country risk premium (CRP) for emerging markets:
```
ERP_country = ERP_mature + CRP
```

## Cost of Debt

**Preferred:** `interest_expense / total_debt` from financial statements, floored at the live risk-free rate + 0.4%, because coupons issued at lower rates understate today's borrowing cost.

**Fallback:** live risk-free rate + the default spread for the company's rating, or for its interest coverage (EBIT / interest expense) when it is unrated. Damodaran, January 2026, large non-financial firms:

| Rating | Interest coverage | Spread over RF |
|---|---|---|
| AAA | 8.5+ | 0.40% |
| AA | 6.5-8.5 | 0.55% |
| A+ / A / A- | 5.5-6.5 / 4.25-5.5 / 3.0-4.25 | 0.70% / 0.78% / 0.89% |
| BBB | 2.5-3.0 | 1.11% |
| BB+ / BB | 2.25-2.5 / 2.0-2.25 | 1.38% / 1.84% |
| B+ / B / B- | 1.75-2.0 / 1.5-1.75 / 1.25-1.5 | 2.75% / 3.21% / 5.09% |
| CCC | 0.8-1.25 | 8.85% |

## Sector Betas and Costs of Capital

Damodaran US industry averages, data as of January 2026 (he updates them each January; use the newer table when it is out). Use the beta when yfinance's is missing or implausible. Use the cost of capital to catch unit, beta, leverage, or tax mistakes, not as a valuation input.

The January costs of capital were computed when Damodaran's ERP was 4.23%. With the December 2026 ERP and Treasury yield above, a correct WACC will usually land about 1 percentage point higher than this column.

| Damodaran US industry | Levered beta | Cost of capital |
|---|---|---|
| Aerospace/Defense | 0.95 | 7.60% |
| Air Transport | 1.19 | 6.72% |
| Auto & Truck | 1.46 | 9.38% |
| Bank (Money Center) | 0.76 | use cost of equity |
| Banks (Regional) | 0.40 | use cost of equity |
| Beverage (Soft) | 0.64 | 6.33% |
| Business & Consumer Services | 0.89 | 7.23% |
| Computers/Peripherals | 1.35 | 9.71% |
| Drugs (Biotechnology) | 1.14 | 8.49% |
| Drugs (Pharmaceutical) | 0.98 | 7.85% |
| Entertainment | 0.83 | 7.13% |
| Food Processing | 0.61 | 5.79% |
| Healthcare Products | 0.91 | 7.54% |
| Household Products | 0.82 | 7.03% |
| Information Services | 0.92 | 7.00% |
| Machinery | 0.96 | 7.70% |
| Oil/Gas (Integrated) | 0.30 | 5.07% |
| Oil/Gas (Production and Exploration) | 0.72 | 6.25% |
| R.E.I.T. | 0.64 | 5.32% |
| Restaurant/Dining | 0.92 | 7.16% |
| Retail (General) | 0.81 | 7.27% |
| Retail (Grocery and Food) | 1.12 | 7.24% |
| Retail (Special Lines) | 1.09 | 8.01% |
| Semiconductor | 1.52 | 10.55% |
| Semiconductor Equip | 1.40 | 9.89% |
| Software (Internet) | 1.69 | 10.66% |
| Software (System & Application) | 1.28 | 9.34% |
| Telecom Services | 0.63 | 5.39% |
| Utility (General) | 0.24 | 4.36% |

For banks and insurers, debt is operational funding, so discount equity cash flows at the cost of equity.

## Size Premium

Default 0. Whether a size premium still exists is disputed, and Damodaran does not use one. If the user wants it, add it to `ke` and disclose it. The bands below are unsourced rules of thumb, not published CRSP or Kroll figures.

| Market cap | Size premium |
|---|---|
| > $20B (mega) | 0% |
| $10-20B (large) | 0% |
| $2-10B (mid) | 0.5-1.0% |
| $500M-$2B (small) | 1.5-2.5% |
| $100-500M (micro) | 2.5-4.0% |
| < $100M (nano) | 4.0%+ |

## Terminal Growth Rate Ceilings

Terminal `g` must be plausible relative to long-run nominal GDP growth. Ceilings (rules of thumb; also keep `g` at or below the currency's risk-free rate):

| Economy | Long-run nominal GDP | Max defensible `g` |
|---|---|---|
| US | 4.0-4.5% | 3.0% |
| Developed Europe | 3.0-4.0% | 2.5% |
| Japan | 1.5-2.5% | 1.5% |
| China | 5.0-6.0% | 4.0% |
| India | 7.0-9.0% | 5.0% |

Global-franchise exporters can argue slightly above local GDP, but rarely above +0.5%.

## Cross-Check: Reverse DCF

`1 / forward P/E + 2.5%` is not a usable check on `ke` for a growing company: it understates the market's required return whenever growth is above the terminal rate for years. Use the reverse DCF in SKILL.md Step 7 instead. It reports how much faster or slower than consensus the company must grow each year to justify the market price. State whether that growth is plausible against the company's history and industry size.
