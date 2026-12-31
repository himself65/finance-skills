# shareholder-votes

Check how shareholders voted on a director or executive compensation proposal. The skill recalculates support from the reported counts and takes the reader to the results filing.

## Triggers

- Which directors at A. O. Smith received the most votes withheld, by share class?
- What was the support rate for Welltower's 2026 say-on-pay proposal, excluding abstentions?

## Platform and setup

Claude Code or Codex with Python 3 and network access to GitHub and SEC filings. No packages, account or API key required. The lookup downloads the public file and filters locally.

## References

- [Lookup and calculation](references/lookup.md)
- [ExecScout data dictionary](https://github.com/Bortlesboat/execscout-data/blob/main/SCHEMA.md) and [data license](https://github.com/Bortlesboat/execscout-data/blob/main/LICENSE) (CC BY 4.0)
