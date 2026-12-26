# Earnings Preview

Generate a pre-earnings briefing for any stock using Yahoo Finance data.

## What it does

- Shows upcoming earnings date and key dates
- Presents consensus EPS and revenue estimates with analyst count and range
- Reviews the company's historical beat/miss track record (last 4 quarters)
- Summarizes analyst sentiment (buy/hold/sell distribution, price targets)
- Highlights key metrics to watch based on recent quarterly trends

## Triggers

`earnings preview for AAPL`, `what to expect from TSLA earnings`, `MSFT reports next week`, `pre-earnings analysis`, `what are analysts expecting`, `will GOOGL beat earnings`, `earnings beat/miss history`, `upcoming earnings`, `consensus estimates`, `EPS expectations`, `what's the street expecting`, `earnings season preview`

## Prerequisites

- Python 3.10+
- `yfinance` (auto-installed if missing)

## Platform

Agents that can run Python with network access to Yahoo Finance (Claude Code, Codex, and similar). Sandboxes that block outbound requests, including Claude.ai by default, cannot fetch the data.

## Setup

No setup required — yfinance pulls data from Yahoo Finance without authentication.

## Reference Files

- `references/api_reference.md` — yfinance API reference for earnings and estimate methods
