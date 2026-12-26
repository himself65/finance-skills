# opencli-reader

Generic read-only **fallback** skill for fetching data from any site opencli supports but this repo doesn't have a dedicated reader for. Use when none of the specialized readers (`twitter-reader`, `linkedin-reader`, `discord-reader`, `telegram-reader`, `yc-reader`) match the request.

## What it does

Routes the user's request to the right [opencli](https://github.com/jackwener/opencli) adapter by looking commands up at runtime (`opencli list`, `opencli <site> --help`) instead of relying on a hand-maintained list. Useful sources include:

- **Market data** — Bloomberg headlines, Reuters, Barchart, Eastmoney, Xueqiu, Sinafinance, THS, TDX
- **Crypto** — CoinGecko, Binance, DefiLlama
- **Community / sentiment** — Reddit, HackerNews, Bluesky, Weibo, Xiaohongshu, Zhihu
- **Long-form / research** — Substack, Medium, arXiv, OpenAlex, Google Scholar, generic `web read`
- **Podcasts / video** — Apple Podcasts, YouTube, Bilibili

**This skill is read-only.** It runs only commands that opencli marks `read`.

## When to use vs. a specialized skill

| Request mentions… | Use this skill? |
|---|---|
| Twitter / X | **No** — use `twitter-reader` |
| LinkedIn | **No** — use `linkedin-reader` |
| Discord | **No** — use `discord-reader` |
| Telegram | **No** — use `telegram-reader` |
| Y Combinator | **No** — use `yc-reader` |
| Anything else opencli supports | **Yes** |

## Triggers

- "use opencli to read from <site>"
- "grab the frontpage from hackernews"
- "read reddit r/wallstreetbets"
- "fetch Eastmoney hot stocks"
- "pull Xueqiu feed"
- "get Bloomberg markets headlines"
- "search arXiv for <topic>"
- "list my Substack feed"
- "browse Bilibili hot"
- Any mention of a source that opencli covers but this repo doesn't have a dedicated skill for

## Platform

Works on **Claude Code** and other CLI-based agents. Does **not** work on Claude.ai — the sandbox restricts network access and binaries required by opencli.

## Setup

```bash
# Choose finance-social-readers when prompted.
npx plugins add himself65/finance-skills

# Or just this skill
npx skills add himself65/finance-skills --skill opencli-reader
```

See the [main README](../../../../README.md) for more installation options.

## Prerequisites

- Node.js >= 20.18.1 and opencli 2.x (`npm install -g @jackwener/opencli`)
- For commands whose help says `Browser: yes`: Chrome with the [OpenCLI Browser Bridge extension](https://chromewebstore.google.com/detail/opencli/ildkmabpimmkaediidaifkhjpohdnifk), logged into the target site

Other commands work without Chrome.

## Reference files

- `references/finance-sources.md` — Finance adapters worth knowing, symbol formats, and fields that mislead
