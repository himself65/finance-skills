# Earnings Recap

Generate a post-earnings analysis for any stock using Yahoo Finance data.

## What it does

- Shows the EPS beat/miss result with surprise percentage
- Presents quarterly financial trends (revenue, margins, EPS) over the last 4-5 quarters
- Calculates the stock price reaction on earnings day
- Compares the reaction to the stock's average earnings-day move
- Provides context on margin trends and revenue growth trajectory

## Triggers

`AAPL earnings recap`, `how did TSLA earnings go`, `MSFT earnings results`, `did NVDA beat earnings`, `post-earnings analysis`, `earnings surprise`, `what happened with GOOGL earnings`, `earnings reaction`, `stock moved after earnings`, `earnings report summary`, `EPS beat or miss`, `quarterly results`, `AMZN reported last night`

## Prerequisites

- Python 3.10+
- `yfinance` (auto-installed if missing)

## Platform

Agents that can run Python with network access to Yahoo Finance (Claude Code, Codex, and similar). Sandboxes that block outbound requests, including Claude.ai by default, cannot fetch the data.

## Setup

No setup required — yfinance pulls data from Yahoo Finance without authentication.

## Reference Files

- `references/api_reference.md` — yfinance API reference for earnings history and financial statement methods
