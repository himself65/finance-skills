# Reading a financial statement cutoff

Checked against the [v3 financial statements reference](https://sosovalue.com/developer/docs/reference/v3-financials) on 2026-12-30.

The helper requests `GET /openapi/v3/parties/{ref}/financials` with
`statement` (income, balance or cashflow), `period` (quarterly or yearly)
and an inclusive `known_as_of` date.

| Response field | Interpretation |
| --- | --- |
| `fiscal_date` | Period end. This determines ordering, not availability. |
| `known_at` | Evidence for the first-disclosure screen. Missing or invalid dates are excluded. |
| `reported_at` | Additional reporting date when available. The helper excludes a row if either date exceeds the cutoff. |
| `currency`, `line_items` | Preserve the supplied units and accounting concepts. A missing concept is unknown. |

The response contains `data.statements`. The helper returns eligible rows
under `statements`, with separate counts for unverifiable and later rows.
It compares dates as supplied, without converting a timestamp to another
time zone. Provider warnings may describe limits on coverage.

## Illustrative example

A fictional company ends its quarter on March 31 and first reports on May 1.
A screen dated April 30 excludes it. A May 1 end-of-day screen can include it.
A pre-open decision on May 1 still requires timestamp evidence. If the company
restates revenue in August, a later request for May 1 can contain the revised
amount. Consult the original filing to recover the figure published in May.
