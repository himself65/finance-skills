# US financial statements by disclosure date

A quarter can end weeks before an investor sees its results. This skill checks
which statements had been disclosed by a given day. The values can still
include later revisions.

## When to use it

- Which quarterly income statement could I have seen on a specific date?
- Did my historical cash-flow screen use a filing published after its cutoff?

## Setup

CLI agents with Python 3.10+ and network access can run the included standard
library script. Configure `SOSO_API_KEY` in the local environment using your
[SoSoValue Develop](https://sosovalue.com/developer) account. Each request uses
quota and the available history depends on account access.

From this directory, request one issuer and statement type at a time.

```sh
python3 scripts/statements.py AAPL.US --as-of 2025-05-01 --statement cashflow --period yearly
```

See [the field guide](references/statement-dates.md) for a worked cutoff example,
the response structure and the limits of historical reconstruction.
