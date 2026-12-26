# Estimate Analysis

Deep-dive into analyst estimates and revision trends for any stock using Yahoo Finance data.

## What it does

- Shows EPS and revenue estimate distributions across all periods (current/next quarter, current/next year)
- Tracks estimate revision trends over 7, 30, 60, and 90-day windows
- Counts upward vs downward revisions to measure revision breadth
- Compares growth estimates against the S&P 500 and named peers
- Assesses historical estimate accuracy with beat/miss patterns

## Triggers

`estimate analysis for AAPL`, `analyst estimate trends for NVDA`, `EPS revisions for TSLA`, `how have estimates changed for MSFT`, `estimate revisions`, `EPS trend`, `revenue estimates`, `consensus changes`, `analyst estimates`, `growth estimates`, `are estimates going up or down`, `estimate momentum`, `revision trend`, `forward estimates`, `bull case vs bear case estimates`, `estimate spread`

## Prerequisites

- Python 3.10+
- `yfinance` (auto-installed if missing)

## Platform

Agents that can run Python with network access to Yahoo Finance (Claude Code, Codex, and similar). Sandboxes that block outbound requests, including Claude.ai by default, cannot fetch the data.

## Setup

No setup required — yfinance pulls data from Yahoo Finance without authentication.

## Reference Files

- `references/api_reference.md` — yfinance API reference for all estimate-related methods
