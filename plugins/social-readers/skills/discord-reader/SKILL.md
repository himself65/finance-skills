---
name: discord-reader
description: >
  Read Discord for financial research through opencli connected to the Discord
  desktop app: servers, channels, members, recent messages in a channel, forum posts
  and threads, and message search. Use this skill whenever the user wants to check their Discord,
  list servers or channels, read or search messages in trading, crypto, or market
  communities, or gauge what a Discord community is saying about a ticker or coin.
  Read-only: it cannot send, react to, edit, or delete messages.
---

# Discord Skill (Read-Only)

If your host has not already executed the shell probes below (for example, in Codex), run the commands inside the `!` wrappers with its shell tool before choosing a setup path. Use the actual output; if shell access is unavailable, report that limitation.

Reads Discord for financial research using [opencli](https://github.com/jackwener/opencli), connected to the Discord desktop app through the Chrome DevTools Protocol (CDP). No bot account or token is needed.

**This skill is read-only.** opencli also exposes `discord-app send` and `discord-app delete`; do not run them, and do not react, edit, or change server settings.

**Version:** opencli 2.0 removed the Discord adapter, so every command here runs the last 1.x release (1.8.8) through `npx`. That leaves a globally installed opencli 2.x untouched, which the other readers need.

---

## Step 1: Check That Discord Is Reachable

**Current environment status:**

```
!`(command -v npx >/dev/null && echo NPX_OK || echo NPX_MISSING; curl -s -m 2 http://127.0.0.1:9232/json/version >/dev/null && echo CDP_READY || echo CDP_NOT_READY) 2>/dev/null`
```

- `NPX_MISSING`: install Node.js >= 20.
- `CDP_READY`: go to Step 2.
- `CDP_NOT_READY`: Discord is closed, or running without the debug port. Ask the user to quit Discord completely and start it with:

```bash
# macOS
/Applications/Discord.app/Contents/MacOS/Discord --remote-debugging-port=9232 --remote-allow-origins=http://127.0.0.1:9232 &

# Linux
discord --remote-debugging-port=9232 --remote-allow-origins=http://127.0.0.1:9232 &
```

Restarting Discord drops any call the user is in, so let them do it or get their agreement first. While the port is open, any program on the machine can control Discord; suggest restarting it normally when the research is done.

**Keep `OPENCLI_CDP_ENDPOINT` set on every command.** Without it, opencli on macOS starts Discord itself, and in a non-interactive shell it kills and restarts a running Discord without asking. With it, an unreachable app just returns `CDP not reachable`. An `export` may not carry over to your next shell call, so put the variable on the command line.

---

## Step 2: Identify What the User Needs

Each command follows this prefix:

```bash
OPENCLI_CDP_ENDPOINT=http://127.0.0.1:9232 npx -y @jackwener/opencli@1.8.8 discord-app <command> -f json
```

| User Request | Command |
|---|---|
| Connection check | `status` |
| List servers | `servers` |
| List channels in the current server | `channels` |
| Read a channel | `read --count 50 --url CHANNEL_URL` |
| Read the channel already open | `read --count 50` |
| List forum posts / threads | `threads --url CHANNEL_URL --limit 30` |
| Read one thread | `thread-read --url THREAD_URL --count 50` |
| Search messages | `search 'QUERY'` |
| Online members of the current channel | `members` |

`read`, `threads`, and `thread-read` also accept `--guild` and `--channel` with an ID or visible name instead of `--url`. `channels` returns a ready-made `url` for each channel.

---

## Step 3: Execute the Command

```bash
OPENCLI_CDP_ENDPOINT=http://127.0.0.1:9232 npx -y @jackwener/opencli@1.8.8 discord-app servers -f json
OPENCLI_CDP_ENDPOINT=http://127.0.0.1:9232 npx -y @jackwener/opencli@1.8.8 discord-app channels -f json
OPENCLI_CDP_ENDPOINT=http://127.0.0.1:9232 npx -y @jackwener/opencli@1.8.8 discord-app read --count 50 --url https://discord.com/channels/GUILD_ID/CHANNEL_ID -f json
OPENCLI_CDP_ENDPOINT=http://127.0.0.1:9232 npx -y @jackwener/opencli@1.8.8 discord-app search '$NVDA' -f json
```

- `channels`, `members`, and `search` act on whatever is open in the app. To switch server first, run `goto --url URL` or a `read` with a target.
- Targeting a channel changes what the user sees in Discord and marks it as read. Say so before moving through several channels.
- The message count is `--count N`; a bare number after `read` is not accepted.
- `read` returns only messages Discord has loaded, so you may get fewer than `--count`. Report the time range you actually got.
- `search` cuts each message to 200 characters and gives no timestamp. `members` stops at 50.
- Put cashtags in single quotes, or the shell expands `$NVDA` to an empty string.
- Always pass `-f json`: 1.x defaults to a table, and its JSON is a bare array without the `ok`/`data` envelope that opencli 2.x uses.
- The first `npx` run downloads the package. Ignore its "Update available" notice, because 2.x has no Discord support.

---

## Step 4: Present the Results

Lead with what matters for the user's research question rather than a raw dump. Attribute each message (username, timestamp when available, content), group search results by theme, and note the bullish or bearish lean and where views are consensus or contrarian. Show server and channel listings as a table of names and types. Keep CDP endpoints and session details private.

---

## Error Reference

| Error | Cause | Fix |
|-------|-------|-----|
| `CDP not reachable at ...` | Discord is not running with the debug port | Repeat Step 1 |
| WebSocket rejected with 403 | Discord started without `--remote-allow-origins` | Restart it with both flags from Step 1 |
| `No ... were found` | Nothing loaded in that view, or no access | Open the channel in Discord and retry |
| `selector returned no rows` / `malformed browser payload` | Discord changed its UI; the 1.x adapter is no longer updated | Tell the user this command no longer works; do not switch to a token-based scraper, which breaks Discord's terms |

---

## Reference Files

- `references/commands.md` — flags and output columns per command
