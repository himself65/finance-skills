---
name: opencli-reader
description: >
  Generic read-only fallback for sources opencli supports but no dedicated skill
  covers: finance sites (Yahoo Finance, Bloomberg, Reuters, Barchart, Eastmoney,
  Xueqiu, Sinafinance), communities (Reddit, HackerNews, Weibo, Zhihu, Xiaohongshu,
  Bilibili), newsletters and blogs (Substack, Medium), research (arXiv, Google
  Scholar), podcasts and video (Apple Podcasts, Xiaoyuzhou, Spotify, YouTube), Weixin,
  Amazon, and more. Use it when the user asks to read or fetch from such a site — for
  example r/wallstreetbets, the HackerNews front page, Eastmoney hot stocks, the
  Xueqiu feed, Bloomberg markets headlines, or an arXiv search — or says "use opencli
  to read". Prefer twitter-reader, linkedin-reader, discord-reader, telegram-reader,
  or yc-reader when the source matches. Read-only: never runs write commands.
---

# opencli Reader (Generic Fallback, Read-Only)

If your host has not already executed the shell probes below (for example, in Codex), run the commands inside the `!` wrappers with its shell tool before choosing a setup path. Use the actual output; if shell access is unavailable, report that limitation.

Generic fallback for any source with an [opencli](https://github.com/jackwener/opencli) adapter. Use it only when **no dedicated finance-skill covers the source**.

**This skill is read-only.** Run only commands whose `access` is `read`.

---

## Step 1: Decide Whether to Use This Skill

| If the user asks about… | Use this skill instead |
|---|---|
| Twitter/X | `twitter-reader` |
| LinkedIn | `linkedin-reader` |
| Discord | `discord-reader` |
| Telegram | `telegram-reader` |
| Y Combinator | `yc-reader` |
| TradingView or Hyperliquid | `tradingview-reader`, `hyperliquid-reader` |
| US stock prices, fundamentals, or option chains | `yfinance-data` |
| Anything else opencli supports | **this skill** |

If one of those skills is not installed, continue here. If opencli has no adapter for the source either, tell the user the request isn't covered rather than scraping it ad hoc.

---

## Step 2: Ensure opencli Is Ready

**Current environment status:**

```
!`(if command -v opencli >/dev/null; then opencli --version; opencli doctor -f json 2>&1 | grep -Eq '"extensionConnected": *true' && echo READY || echo SETUP_NEEDED; else echo NOT_INSTALLED; fi) 2>/dev/null`
```

- `NOT_INSTALLED`: `npm install -g @jackwener/opencli` (Node.js >= 20.18.1).
- Version 1.x: the commands and output below target 2.x. Tell the user that upgrading removes the 1.x plugin and desktop-app commands, then run the same install command if they agree.
- `SETUP_NEEDED`: the Browser Bridge extension is not connected. Commands whose help says `Browser: no` still work. For the others, ask the user to install **OpenCLI** from the [Chrome Web Store](https://chromewebstore.google.com/detail/opencli/ildkmabpimmkaediidaifkhjpohdnifk), log into the target site in that Chrome profile, and re-run `opencli doctor` (check `data.extensionConnected`; the exit code is 0 either way).

---

## Step 3: Discover the Command

The registry has over 1,200 commands and changes often, so look commands up instead of recalling them:

```bash
opencli list 'options'                       # search names and descriptions
opencli list --site eastmoney --limit 100    # every command for one site
opencli <site> --help                        # same, with [read] / [write] markers
opencli <site> <command> --help -f json      # arguments, defaults, columns, access, browser
```

`opencli list` returns 25 rows by default (max 100). When `data.nextOffset` is present there are more: pass it as `--offset`.

Read three things from the command help before running it:

- **`access`**: run it only if it is `read`. Skip anything marked `write`, including `login`, which opens a sign-in window the user should handle.
- **`browser`**: `true` means it drives the user's Chrome session and needs the extension, plus a login on sites that require one. `false` is plain HTTP and works without Chrome.
- **`description`**: some `read` commands return the user's own account data (saved items, history, orders, messages, holdings). Run those only when the user asks for them.

For finance sites, read `references/finance-sources.md` first: several commands return something other than what their name suggests.

---

## Step 4: Execute the Command

```bash
opencli hackernews top --limit 20
opencli reddit subreddit wallstreetbets --sort top --time day --limit 20
opencli eastmoney kuaixun --limit 20
opencli bloomberg markets --limit 20
opencli arxiv search 'volatility surface' --limit 10
opencli substack search 'credit spreads' --limit 10
opencli web read --url 'https://example.com/article' --stdout true
```

- Always pass `--limit` where the command has one. Defaults vary, and Bloomberg's is 1.
- `web read` saves Markdown and images under `./web-articles` unless you pass `--stdout true`, which prints the Markdown without the JSON envelope. It uses the user's Chrome.
- Put queries with `$` in single quotes.

Output is JSON by default, wrapped in an envelope: rows are in `data` when `ok` is true, and `error.code`, `error.message`, and `error.hint` explain a failure. `-f csv`, `-f md`, `-f yaml`, and `-f table` are also available; CSV prints bare rows without the envelope.

---

## Step 5: Handle Failures

| Exit code | Meaning | What to do |
|---|---|---|
| 2 | Bad argument or unknown command | Re-read the command help |
| 66 | Empty result | Try a broader query; some commands return an empty `data` list with exit 0 instead |
| 69 | Browser Bridge not connected | `opencli daemon restart`, then `opencli doctor` |
| 75 | Timed out | Retry once |
| 77 | Not logged in | Ask the user to log into the site in Chrome |

A CAPTCHA or rate limit is not an adapter fault: wait, or ask the user to open the site. If the command still fails, the site has probably changed. Re-run it with `--trace retain-on-failure`; the error then includes a `trace.summaryPath` with the diagnosis. Tell the user which adapter broke and that they can report it at https://github.com/jackwener/opencli/issues. Traces can contain session details, so don't post one for them, and don't silently switch to hand-rolled scraping.

---

## Step 6: Present the Results

Answer the user's actual question instead of dumping JSON. Attribute each item to its site with a URL where available. For market data, give price, change, volume, and the as-of time or session, and state the currency and units, which many Chinese adapters leave implicit. For posts and news, give timestamps and engagement; for papers, title, authors, date, and link. Keep browser session details private.

---

## Reference Files

- `references/finance-sources.md` — finance adapters worth knowing, symbol formats, and fields that mislead
