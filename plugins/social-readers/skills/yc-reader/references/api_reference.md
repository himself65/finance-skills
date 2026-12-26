# yc-oss API Reference

Complete reference for the [yc-oss/api](https://github.com/yc-oss/api), an unofficial open-source API indexing all publicly launched Y Combinator companies.

**Base URL:** `https://yc-oss.github.io/api/`

**Authentication:** None required — all endpoints are public.

**Format:** Static JSON files, updated daily via GitHub Actions. Counts below are from 2026-12-26.

Contents: Company Schema · Endpoints · Research Workflows · Discovering Valid Names · Limitations

---

## Company Schema

Each company object contains:

| Field | Type | Description |
|---|---|---|
| `id` | number | Internal ID |
| `name` | string | Company name |
| `slug` | string | URL-safe identifier |
| `former_names` | string[] | Previous company names |
| `small_logo_thumb_url` | string | Logo thumbnail URL |
| `website` | string | Company website URL |
| `all_locations` | string | Comma-separated locations |
| `long_description` | string | Full company description |
| `one_liner` | string | One-line summary |
| `team_size` | number or null | Team size (null for about 2% of companies) |
| `industry` | string | Primary industry |
| `subindustry` | string | Sub-industry classification |
| `launched_at` | number | Unix timestamp of YC launch |
| `tags` | string[] | Category tags |
| `tags_highlighted` | string[] | Featured tags |
| `top_company` | boolean | Whether it's a top YC company |
| `isHiring` | boolean | Currently hiring |
| `nonprofit` | boolean | Non-profit organization |
| `batch` | string | YC batch (e.g., "Winter 2026", "Summer 2009") |
| `status` | string | Company status ("Active", "Acquired", "Inactive", "Public") |
| `industries` | string[] | All industry classifications |
| `regions` | string[] | Geographic regions |
| `stage` | string | `Early` or `Growth` |
| `url` | string | YC profile URL (ycombinator.com) |
| `api` | string | API endpoint URL for this company |

---

## Endpoints

### Metadata

```bash
curl -s https://yc-oss.github.io/api/meta.json | jq .
```

Returns overall statistics: total company count, list of all batches (with counts), all industries (with counts), and all tags (with counts). Use this to discover valid batch/industry/tag names.

### Company Collections

| Endpoint | Description | Approx. Count |
|---|---|---|
| `companies/all.json` | All launched companies | 6,425 |
| `companies/top.json` | Companies YC marks as top | 91 |
| `companies/hiring.json` | Currently hiring | 1,468 |
| `companies/nonprofit.json` | Non-profit organizations | 42 |

The founder-diversity files (`black-founded`, `hispanic-latino-founded`, `women-founded`) still exist but are empty (`[]`), because the upstream data no longer carries those flags. Say the data is unavailable; do not report zero companies.

```bash
# Top YC companies
curl -s https://yc-oss.github.io/api/companies/top.json | jq '.[:5] | .[] | {name, one_liner, batch, team_size}'

# Currently hiring
curl -s https://yc-oss.github.io/api/companies/hiring.json | jq length
```

### Batches

Pattern: `batches/{season}-{year}.json`

Seasons: `winter`, `spring`, `summer`, `fall`

```bash
# Summer 2026 batch
curl -s https://yc-oss.github.io/api/batches/summer-2026.json | jq length

# Spring 2026 batch
curl -s https://yc-oss.github.io/api/batches/spring-2026.json | jq '.[:5] | .[] | {name, one_liner}'

# Fall 2025 batch
curl -s https://yc-oss.github.io/api/batches/fall-2025.json | jq .
```

Historical batches go back to `summer-2005`.

### Single company profile

Pattern: `batches/{batch-slug}/{company-slug}.json`

Use the long batch slug. Company slug is the same lowercase-hyphenated form used in the `slug` field.

```bash
# Airbnb profile
curl -s https://yc-oss.github.io/api/batches/winter-2009/airbnb.json | jq .

# Stripe profile
curl -s https://yc-oss.github.io/api/batches/summer-2009/stripe.json | jq '{name, one_liner, team_size, status}'
```

### Industries

Pattern: `industries/{industry-name}.json`

Use lowercase with hyphens for multi-word names.

**Notable industries:**

| Industry | Endpoint | Approx. Count |
|---|---|---|
| B2B | `industries/b2b.json` | 3,260 |
| Consumer | `industries/consumer.json` | 893 |
| Healthcare | `industries/healthcare.json` | 721 |
| Fintech | `industries/fintech.json` | 673 |
| Engineering/Product/Design | `industries/engineering-product-and-design.json` | 637 |
| Real Estate & Construction | `industries/real-estate-and-construction.json` | 166 |
| Government | `industries/government.json` | 47 |
| Education | `industries/education.json` | 125 |
| Infrastructure | `industries/infrastructure.json` | 349 |

```bash
# Fintech companies
curl -s https://yc-oss.github.io/api/industries/fintech.json | jq '.[:10] | .[] | {name, one_liner, batch, isHiring}'

# Healthcare companies hiring
curl -s https://yc-oss.github.io/api/industries/healthcare.json | jq '[.[] | select(.isHiring == true)] | length'
```

### Tags

Pattern: `tags/{tag-name}.json`

Use lowercase with hyphens for multi-word names.

**Notable tags:**

| Tag | Endpoint | Approx. Count |
|---|---|---|
| SaaS | `tags/saas.json` | 1,104 |
| AI | `tags/ai.json` | 1,934 |
| Developer Tools | `tags/developer-tools.json` | 589 |
| Marketplace | `tags/marketplace.json` | 309 |
| Open Source | `tags/open-source.json` | 184 |
| Climate | `tags/climate.json` | 144 |
| Crypto/Web3 | `tags/crypto-web3.json` | 93 |
| Robotics | `tags/robotics.json` | 178 |
| Automation | `tags/automation.json` | 103 |

```bash
# AI-tagged companies
curl -s https://yc-oss.github.io/api/tags/ai.json | jq '.[:10] | .[] | {name, one_liner, batch}'

# Developer tools that are hiring
curl -s https://yc-oss.github.io/api/tags/developer-tools.json | jq '[.[] | select(.isHiring == true)] | .[:10] | .[] | {name, one_liner, website}'
```

---

## Research Workflows

### Analyze a batch

```bash
# Get batch companies
curl -s https://yc-oss.github.io/api/batches/summer-2026.json | jq length

# Summarize by industry
curl -s https://yc-oss.github.io/api/batches/summer-2026.json | jq 'group_by(.industry) | map({industry: .[0].industry, count: length}) | sort_by(-.count)'

# Find hiring companies in the batch
curl -s https://yc-oss.github.io/api/batches/summer-2026.json | jq '[.[] | select(.isHiring == true)] | .[] | {name, one_liner, website}'
```

### Find fintech/finance startups

```bash
# All fintech companies
curl -s https://yc-oss.github.io/api/industries/fintech.json | jq '.[:20] | .[] | {name, one_liner, batch, team_size, status}'

# Active fintech companies that are hiring
curl -s https://yc-oss.github.io/api/industries/fintech.json | jq '[.[] | select(.isHiring == true and .status == "Active")] | .[:15] | .[] | {name, one_liner, batch, team_size, website}'
```

### Track hiring trends (growth signal)

```bash
# Largest hiring companies
curl -s https://yc-oss.github.io/api/companies/hiring.json | jq 'sort_by(-(.team_size // 0)) | .[:20] | .[] | {name, team_size, industry, batch}'

# Hiring companies in AI
curl -s https://yc-oss.github.io/api/tags/ai.json | jq '[.[] | select(.isHiring == true)] | sort_by(-(.team_size // 0)) | .[:15] | .[] | {name, team_size, one_liner}'
```

### Search for a specific company

```bash
# Search by name (case-insensitive)
curl -s https://yc-oss.github.io/api/companies/all.json | jq '[.[] | select(.name | test("stripe"; "i"))]'

# Search in one-liners
curl -s https://yc-oss.github.io/api/companies/all.json | jq '[.[] | select(.one_liner | test("payment"; "i"))] | .[:10] | .[] | {name, one_liner, batch}'
```

### Top companies analysis

```bash
# Top companies with details
curl -s https://yc-oss.github.io/api/companies/top.json | jq '.[] | {name, one_liner, batch, team_size, status, industry}'

# Top companies by team size
curl -s https://yc-oss.github.io/api/companies/top.json | jq 'sort_by(-(.team_size // 0)) | .[:10] | .[] | {name, team_size, batch}'
```

### Export for analysis

```bash
# CSV export (name, batch, industry, team_size, status)
curl -s https://yc-oss.github.io/api/companies/top.json | jq -r '.[] | [.name, .batch, .industry, .team_size, .status] | @csv' > yc_top.csv

# JSON subset for processing
curl -s https://yc-oss.github.io/api/industries/fintech.json | jq '[.[] | {name, one_liner, batch, team_size, website, isHiring}]' > fintech_yc.json
```

---

## Discovering Valid Names

When the user asks for a batch, industry, or tag that you're not sure about, query `meta.json`:

```bash
# List all batch names
curl -s https://yc-oss.github.io/api/meta.json | jq '.batches | keys_unsorted'

# List all industry names
curl -s https://yc-oss.github.io/api/meta.json | jq '.industries | keys'

# List all tag names
curl -s https://yc-oss.github.io/api/meta.json | jq '.tags | keys'

# Search for a tag name
curl -s https://yc-oss.github.io/api/meta.json | jq '[.tags | keys[] | select(test("fintech"))]'
```

---

## Limitations

- **Read-only** — Static JSON files, no search API or query parameters
- **No founder details** — Company profiles don't include individual founder names or bios
- **No funding data** — Funding amounts, valuations, and investor details are not included
- **No revenue/financial data** — Only public metadata (team size, hiring status, industry)
- **Updated daily** — Data may be up to 24 hours behind YC's live directory
- **Publicly launched only** — Stealth companies not yet launched on YC are excluded
