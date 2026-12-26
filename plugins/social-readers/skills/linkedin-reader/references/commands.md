# opencli LinkedIn Command Reference (Read-Only)

Checked against opencli 2.2.0 (December 2026). For the current flags and columns of any command, run `opencli linkedin <command> --help -f json`; it needs no browser.

## Job search filters (`search`)

| Flag | Default | Values |
|------|---------|-------------|
| `--location` | — | Location text (e.g., "San Francisco Bay Area") |
| `--limit` | 10 | Number of results (max 100) |
| `--start` | 0 | Pagination offset |
| `--details` | false | `true` adds full descriptions and apply URLs (slower) |
| `--company` | — | Comma-separated company names or LinkedIn company IDs |
| `--experience-level` | — | Comma-separated: `internship`, `entry`, `associate`, `mid-senior`, `director`, `executive` |
| `--job-type` | — | Comma-separated: `full-time`, `part-time`, `contract`, `temporary`, `volunteer`, `internship`, `other` |
| `--date-posted` | — | One of: `any`, `month`, `week`, `24h` |
| `--remote` | — | Comma-separated: `on-site`, `hybrid`, `remote` |

```bash
opencli linkedin search 'investment banking' \
  --location 'New York' \
  --experience-level associate \
  --job-type full-time \
  --date-posted month \
  --details true \
  --limit 20
```

## Output columns

| Command | Columns |
|---|---|
| `timeline` | `rank`, `author`, `author_url`, `headline`, `text`, `posted_at`, `reactions`, `comments`, `url` |
| `posts` | `rank`, `author`, `posted_at`, `body`, `reactions`, `comments`, `reposts`, `impressions`, `media`, `media_urls`, `url`, `raw_text` |
| `profile-read` | `profile_url`, `name`, `headline`, `location`, `about`, `experience`, `education`, `services`, `featured` |
| `company` | `name`, `industry`, `size`, `headquarters`, `founded`, `website`, `specialties`, `followers`, `about`, `url` |
| `search` | `rank`, `title`, `company`, `location`, `listed`, `salary`, `url`; with `--details true` also `description`, `apply_url`, `detail_error` |
| `job-detail` | `title`, `company`, `location`, `workplace_type`, `job_type`, `applicants`, `listed`, `apply_url`, `company_url`, `url`, `description` |

The post text is in `text` for `timeline` but in `body` for `posts`.

`size` on a company page is LinkedIn's self-reported headcount band, not the figure in the company's filings.

## Export

```bash
opencli linkedin search 'hedge fund' --limit 50 -f csv > hedge_fund_jobs.csv
```
