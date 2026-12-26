---
name: twitter-reader
description: >
  Read Twitter/X for financial research through opencli: the user's home timeline,
  tweet search, trending topics, bookmarks, a user's recent tweets, threads,
  articles, profiles, followers and following, and notifications. Use this skill
  whenever the user wants to know what people are saying on Twitter/X or fintwit
  about a stock, topic, or market event, check their feed or bookmarks, see what's
  trending, or look up an @account and its posts. Read-only: it cannot post, like,
  retweet, reply, or follow.
---

# Twitter Skill (Read-Only)

If your host has not already executed the shell probes below (for example, in Codex), run the commands inside the `!` wrappers with its shell tool before choosing a setup path. Use the actual output; if shell access is unavailable, report that limitation.

Reads Twitter/X for financial research using [opencli](https://github.com/jackwener/opencli), which reuses the user's logged-in Chrome session. No API keys are needed.

**This skill is read-only.** Run only the commands listed in Step 2. opencli also exposes commands that post, message, or change the account; `references/commands.md` lists them.

---

## Step 1: Ensure opencli Is Installed and Ready

**Current environment status:**

```
!`(if command -v opencli >/dev/null; then opencli --version; opencli doctor -f json 2>&1 | grep -Eq '"extensionConnected": *true' && echo READY || echo SETUP_NEEDED; else echo NOT_INSTALLED; fi) 2>/dev/null`
```

- `READY` with version 2.x: go to Step 2.
- `NOT_INSTALLED`: `npm install -g @jackwener/opencli` (Node.js >= 20.18.1).
- Version 1.x: the commands and output below target 2.x. Tell the user that upgrading removes the 1.x plugin and desktop-app commands, then run the same install command if they agree.
- `SETUP_NEEDED`: the Browser Bridge extension is not connected. Ask the user to:
  1. Install **OpenCLI** from the [Chrome Web Store](https://chromewebstore.google.com/detail/opencli/ildkmabpimmkaediidaifkhjpohdnifk) (or load the zip from the [Releases page](https://github.com/jackwener/opencli/releases) unpacked in `chrome://extensions`).
  2. Log into x.com in that Chrome profile.
  3. Re-run `opencli doctor`.

`opencli doctor` exits 0 even when the extension is missing, so read `data.extensionConnected` and `data.issues`, not the exit code.

---

## Step 2: Identify What the User Needs

| User Request | Command | Key Flags |
|---|---|---|
| Home feed / timeline | `opencli twitter timeline` | `--type for-you\|following`, `--limit N` (default 20) |
| Search tweets | `opencli twitter search 'QUERY'` | `--product top\|live`, `--from USER`, `--exclude replies\|retweets`, `--limit N` (default 15) |
| Find accounts | `opencli twitter search 'QUERY' --type people` | `--limit N` |
| Trending topics | `opencli twitter trending` | `--limit N` (default 20) |
| Bookmarks | `opencli twitter bookmarks` | `--limit N` (default 20) |
| Recent tweets from a user | `opencli twitter tweets USERNAME` | `--limit N` (default 20), `--expand-urls true` |
| View a specific thread | `opencli twitter thread TWEET_ID_OR_URL` | `--limit N` (default 50) |
| Twitter article | `opencli twitter article TWEET_ID_OR_URL` | — |
| User profile | `opencli twitter profile USERNAME` | — |
| Followers / following | `opencli twitter followers USERNAME`, `following USERNAME` | `--limit N` (default 50) |
| The user's X lists | `opencli twitter lists`, then `opencli twitter list-tweets LIST_ID` | `--limit N` (default 50) |
| Notifications | `opencli twitter notifications` | `--limit N` (default 20) |

`tweets`, `profile`, `followers`, and `following` fall back to the logged-in user when USERNAME is omitted, so always pass it when the question is about someone else.

---

## Step 3: Execute the Command

```bash
opencli twitter search '$AAPL earnings' --product live --exclude retweets --limit 20
opencli twitter search 'Fed rate decision since:2026-12-01' --limit 20
opencli twitter tweets elerianm --limit 20
opencli twitter timeline --type following --limit 20
```

- **Put cashtag queries in single quotes.** In double quotes the shell expands `$AAPL` to an empty string and the search silently runs without the ticker.
- Use `--product live` for breaking news and earnings reactions; the default (`top`) ranks by engagement and can be days old.
- Raw X operators work inside the query: `from:`, `since:YYYY-MM-DD`, `until:`, `lang:en`, `OR`, `"exact phrase"`.
- Start with a `--limit` of 10-20 and raise it only if the user asks for more.

Output is JSON by default, wrapped in an envelope: rows are in `data` when `ok` is true, and `error.code`, `error.message`, and `error.hint` explain a failure. `-f csv`, `-f md`, `-f yaml`, and `-f table` are also available; CSV prints bare rows without the envelope.

Tweet rows include `id`, `author` (handle without `@`), `text`, `created_at`, `likes`, `retweets`, `replies`, `views`, `url`, and media, card, and quoted-tweet fields. See `references/commands.md` for the other commands.

---

## Step 4: Present the Results

Lead with what matters for the user's research question rather than a raw dump. Attribute each tweet (@handle, text, engagement such as likes and views, and the URL when the user may want the full thread), group search results by theme, and note the bullish or bearish lean and where views are consensus or contrarian. Say how many tweets the read rests on and their date range: a 20-tweet search is a sample, not a measure of market sentiment. For profiles, give follower count, bio, and notable recent activity. Keep browser session details private.

---

## Error Reference

| Exit code | Meaning | Fix |
|---|---|---|
| 2 | Bad argument or unknown command | Check `opencli twitter <command> --help` |
| 66 | Empty result | Broaden the query, or check that the page shows content in Chrome |
| 69 | Browser Bridge not connected | Enable the extension, then `opencli daemon restart` and `opencli doctor` |
| 75 | Timed out | Retry once |
| 77 | Not logged in | Log into x.com in Chrome (refresh the page if already logged in) |

If the site rate-limits, wait a few minutes before retrying; repeated calls put the user's account at risk.

---

## Reference Files

- `references/commands.md` — output columns per command, extra flags, and the write commands to avoid
