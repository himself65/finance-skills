# discord-reader

Read-only Discord skill for financial research using [opencli](https://github.com/jackwener/opencli).

## What it does

Reads Discord for financial research — reading trading server messages, searching for market discussions, monitoring crypto/market groups, and tracking sentiment in financial communities. Capabilities include:

- **Servers** — list all joined servers
- **Channels** — list channels in the active server
- **Messages** — read recent messages from the active channel, or one given by URL, ID, or name
- **Forum posts and threads** — list and read them
- **Search** — find messages by keyword in the current server or channel
- **Members** — list online members in the active server

**This skill is read-only.** It does NOT support sending messages, reacting, editing, deleting, or any write operations.

## Authentication

No bot account or token extraction needed — opencli connects to Discord Desktop via Chrome DevTools Protocol (CDP). Discord must be started with a debug port (see Prerequisites).

## Triggers

- "check my Discord", "search Discord for", "read Discord messages"
- "what's happening in the trading Discord", "show Discord channels"
- "Discord sentiment on BTC", "what are people saying in Discord about AAPL"
- "monitor crypto Discord", "list my servers"
- Any mention of Discord in context of financial news or market research

## Platform

Works on **Claude Code** and other CLI-based agents. Does **not** work on Claude.ai — the sandbox restricts network access and binaries required by opencli.

## Setup

```bash
# Choose finance-social-readers when prompted.
npx plugins add himself65/finance-skills

# Or install just this skill
npx skills add himself65/finance-skills --skill discord-reader
```

See the [main README](../../../../README.md) for more installation options.

## Prerequisites

- Node.js >= 20 (the skill runs `npx -y @jackwener/opencli@1.8.8`)
- Discord Desktop started with `--remote-debugging-port=9232 --remote-allow-origins=http://127.0.0.1:9232`

The Browser Bridge extension is **not** required — the adapter only uses CDP.

## Maintainer notes

opencli 2.0 removed its desktop-app adapters, so the skill is pinned to 1.8.8, the last 1.x release. The pin does not affect a global opencli 2.x. The adapter gets no more upstream fixes; if a Discord UI change breaks its selectors, port it to a 2.x user adapter under `opencli-plugins/` or retire the skill.

The environment probe only checks the CDP port. It must not call `discord-app status`: without `OPENCLI_CDP_ENDPOINT`, opencli 1.8.8 restarts a running Discord on macOS, and it skips the confirmation when stdin is not a terminal.

## Reference files

- `references/commands.md` — Complete read command reference with flags and output columns
