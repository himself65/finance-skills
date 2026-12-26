---
name: linkedin-reader
description: >
  Read LinkedIn for financial research through opencli: the user's feed, one person's
  posts or profile, company pages (headcount, industry, followers), and job search with
  location, seniority, job type, remote, company, and date filters. Use this skill
  whenever the user wants to check their LinkedIn feed, see what an executive, analyst,
  or their network is posting about a company, market, or earnings, look up a company or
  person on LinkedIn, or search finance and trading jobs or a company's open roles.
  Read-only: it cannot post, like, comment, connect, message, or apply.
---

# LinkedIn Skill (Read-Only)

If your host has not already executed the shell probes below (for example, in Codex), run the commands inside the `!` wrappers with its shell tool before choosing a setup path. Use the actual output; if shell access is unavailable, report that limitation.

Reads LinkedIn for financial research using [opencli](https://github.com/jackwener/opencli), which reuses the user's logged-in Chrome session. No API keys are needed.

**This skill is read-only.** Run only the commands listed in Step 2. opencli also exposes `connect`, `safe-send`, and `salesnav-message`, which contact other people; do not run them, even as a dry run. Applying to jobs, liking, and commenting are out of scope too.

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
  2. Log into linkedin.com in that Chrome profile.
  3. Re-run `opencli doctor`.

`opencli doctor` exits 0 even when the extension is missing, so read `data.extensionConnected` and `data.issues`, not the exit code.

---

## Step 2: Identify What the User Needs

| User Request | Command | Key Flags |
|---|---|---|
| Home feed / posts | `opencli linkedin timeline` | `--limit N` (default 20, max 100) |
| One person's posts | `opencli linkedin posts --profile-url URL` | `--limit N` (default 20, max 100) |
| One person's background | `opencli linkedin profile-read --profile-url URL` | — |
| Company page (size, HQ, followers) | `opencli linkedin company NAME_OR_URL` | — |
| Search for jobs | `opencli linkedin search 'QUERY'` | `--location`, `--company`, `--experience-level`, `--job-type`, `--remote`, `--date-posted`, `--limit N` (default 10, max 100), `--details true` |
| One job posting | `opencli linkedin job-detail JOB_ID_OR_URL` | — |

- `search` covers job listings only. There is no keyword search over posts: for commentary on a topic, read the feed or named people's posts and filter by topic, and tell the user that this is the coverage.
- `posts` and `profile-read` need a `/in/<handle>/` URL and default to the user's own profile when `--profile-url` is omitted. They do not accept company pages.
- The user's inbox, connections, invitations, and profile analytics are personal; read them only if the user explicitly asks.

---

## Step 3: Execute the Command

```bash
opencli linkedin timeline --limit 20
opencli linkedin company nvidia
opencli linkedin search 'quantitative analyst' --location 'New York' --date-posted week --limit 15
opencli linkedin search 'engineer' --company 'Citadel,Jane Street' --limit 20
```

Start with a `--limit` of 10-20, and use `--details true` only when the user needs full descriptions, because it opens each listing. Results stop at `--limit`, so a row count is not a company's total number of open roles.

Output is JSON by default, wrapped in an envelope: rows are in `data` when `ok` is true, and `error.code`, `error.message`, and `error.hint` explain a failure. `-f csv`, `-f md`, `-f yaml`, and `-f table` are also available; CSV prints bare rows without the envelope.

---

## Step 4: Present the Results

Lead with what matters for the user's research question rather than a raw dump. For feed posts, attribute each one (author, headline, text, reactions and comments, URL), highlight market commentary, analyst takes, and earnings reactions, and note the bullish or bearish lean and where views are consensus or contrarian. For job results, give title, company, location, salary when available, posting date, and the listing URL. Keep browser session details private.

---

## Error Reference

| Exit code | Meaning | Fix |
|---|---|---|
| 2 | Bad argument or unknown command | Check `opencli linkedin <command> --help` |
| 66 | Empty result | Broaden the query, or check that the page shows content in Chrome |
| 69 | Browser Bridge not connected | Enable the extension, then `opencli daemon restart` and `opencli doctor` |
| 75 | Timed out | Retry once |
| 77 | Not logged in | Log into linkedin.com in Chrome (refresh the page if already logged in) |

If the site rate-limits, wait a few minutes before retrying; repeated calls put the user's account at risk.

---

## Reference Files

- `references/commands.md` — job-search filter values and output columns per command
