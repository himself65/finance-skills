# Finance Skills

**Ask your AI agent about markets in plain English, and have it work from real data and established methods.**

Finance Skills is a set of 25 skills for AI agents such as Claude Code and OpenAI Codex. A skill is a folder of instructions, and sometimes code, that your agent loads when your question calls for it. These teach it where to get market data, how to run an analysis correctly, and which data traps to avoid. You don't call an API or learn commands: install the skills, then ask.

![Payoff chart of an iron condor with max profit, max loss, breakevens, and sliders for strikes, volatility, and days to expiry](docs/images/options-payoff.png)

*The `options-payoff` skill's chart, filled in with an example position: "Show the payoff of a 90/95/105/110 iron condor for a $1.50 credit, 30 days out, 20% IV, stock at $100."*

> [!WARNING]
> For education and information only, not financial advice. The skills read and analyze data; they never place trades. Do your own research and consult a qualified advisor before investing.

## What you can ask

| Ask your agent | Skill | What you get |
|---|---|---|
| "Is NVDA overvalued?" | [company-valuation](plugins/market-analysis/skills/company-valuation/) | A DCF and peer-multiple estimate of fair value, with bull, base, and bear cases |
| "What should I watch in Apple's next earnings?" | [earnings-preview](plugins/market-analysis/skills/earnings-preview/) | Report date, consensus estimates, beat/miss record, and key things to watch |
| "What else drops when AMD drops?" | [stock-correlation](plugins/market-analysis/skills/stock-correlation/) | The most correlated peers, with beta and behavior on bad days |
| "Could I sell $2M of this small cap without moving the price?" | [stock-liquidity](plugins/market-analysis/skills/stock-liquidity/) | A liquidity grade and an estimate of price impact |
| "Does TSLA pass Minervini's trend template?" | [sepa-strategy](plugins/market-analysis/skills/sepa-strategy/) | A check of each condition, the stage, and the setup |
| "What is fintwit saying about oil?" | [twitter-reader](plugins/social-readers/skills/twitter-reader/) | A summary of recent posts, read through your own login |
| "Which perps have the highest funding on Hyperliquid?" | [hyperliquid-reader](plugins/data-providers/skills/hyperliquid-reader/) | Live funding rates, compared with Binance and Bybit |
| "Should I join this startup?" | [startup-analysis](plugins/startup-tools/skills/startup-analysis/) | Separate verdicts for an investor, a job applicant, and a founder |

## Quick start

**1. Install.** For Claude Code, Cursor, and other agents:

```bash
npx plugins add himself65/finance-skills
```

Choose `finance-market-analysis` when prompted. It is the best place to start: it needs no account or API key. Add other groups whenever you want them.

For OpenAI Codex:

```bash
codex plugin marketplace add himself65/finance-skills
codex plugin add finance-market-analysis@finance-skills
```

**2. Ask.** Start a new session and try:

> What does the street expect from Apple's next earnings report?

Your agent picks the skill by itself. The first run may install the `yfinance` Python package.

<details>
<summary>Other ways to install</summary>

- Every group, without prompts: `npx plugins add himself65/finance-skills --yes`
- One skill: `npx skills add himself65/finance-skills --skill yfinance-data`
- Another agent: `npx skills add himself65/finance-skills -a <agent-name>`
- ZIP files: each [release](https://github.com/himself65/finance-skills/releases/latest) has one ZIP per group and per skill
- Codex desktop app, ZIP imports, and older Codex clients: see the [Codex guide](docs/codex.md)

</details>

## What you need

Most skills run commands and fetch live data, so they need an agent with shell and network access, such as Claude Code or Codex. Most do not work on Claude.ai, whose sandbox restricts network access.

| Group | Good for | Requires |
|---|---|---|
| [Market analysis](#market-analysis-finance-market-analysis) | Valuation, earnings, options, ETFs, correlation, liquidity | Python 3.10+. Free Yahoo Finance data, no key |
| [Social readers](#social-readers-finance-social-readers) | Reading Twitter/X, LinkedIn, Discord, Telegram, Reddit, and more | Depends on the source: usually Node.js, a command-line tool, and your own login. YC data needs none of these |
| [Data providers](#data-providers-finance-data-providers) | Sentiment, short interest, shareholder votes, TradingView, Hyperliquid, Strait of Hormuz | Adanos and Fintel need API keys, and Fintel is paid. TradingView needs its macOS app. Hyperliquid needs Node.js. Shareholder votes and Hormuz need no key |
| [Startup tools](#startup-tools-finance-startup-tools) | Judging a startup as an investor, employee, or founder | Web search |
| [UI tools](#ui-tools-finance-ui-tools) | Charts, diagrams, and interactive explainers | Nothing extra. Also works on Claude.ai |

## All skills

### Market Analysis (`finance-market-analysis`)

Stock analysis, earnings, estimates, correlations, liquidity, ETFs, options payoff, and trading strategies via yfinance.

| Skill | Description |
|---|---|
| [company-valuation](plugins/market-analysis/skills/company-valuation/) | DCF + relative + SOTP triangulation — implied share price, reverse DCF, WACC × g sensitivity, Bull/Base/Bear scenarios |
| [earnings-preview](plugins/market-analysis/skills/earnings-preview/) | Pre-earnings briefing — consensus estimates, beat/miss history, analyst sentiment |
| [earnings-recap](plugins/market-analysis/skills/earnings-recap/) | Post-earnings analysis — actual vs estimated EPS, price reaction, margin trends |
| [estimate-analysis](plugins/market-analysis/skills/estimate-analysis/) | Analyst estimate deep-dive — revision trends, growth projections, historical accuracy |
| [etf-premium](plugins/market-analysis/skills/etf-premium/) | ETF premium/discount vs NAV — market price comparison, peer analysis, category screener |
| [options-payoff](plugins/market-analysis/skills/options-payoff/) | Interactive options payoff charts with dynamic controls |
| [saas-valuation-compression](plugins/market-analysis/skills/saas-valuation-compression/) | SaaS valuation compression analysis — ARR multiples, cause attribution, peer comparisons |
| [sepa-strategy](plugins/market-analysis/skills/sepa-strategy/) | SEPA strategy analysis — Minervini's trend template, VCP patterns, entry points, position sizing |
| [stock-correlation](plugins/market-analysis/skills/stock-correlation/) | Correlation analysis — sector peers, co-movement, pair-trading candidates |
| [stock-liquidity](plugins/market-analysis/skills/stock-liquidity/) | Liquidity analysis — spreads, volume profiles, market impact, Amihud ratio |
| [yfinance-data](plugins/market-analysis/skills/yfinance-data/) | Market data via yfinance — prices, financials, options, dividends, earnings |

### Social Readers (`finance-social-readers`)

Read-only social media and research feeds — Twitter/X, Discord, LinkedIn, Telegram, Y Combinator, and a generic opencli fallback for 100+ other sources.

| Skill | Description |
|---|---|
| [discord-reader](plugins/social-readers/skills/discord-reader/) | Read-only Discord research via [opencli](https://github.com/jackwener/opencli) 1.8.8, run through `npx` because 2.x dropped Discord |
| [linkedin-reader](plugins/social-readers/skills/linkedin-reader/) | Read-only LinkedIn feed, profiles, company pages, posts & job search via [opencli](https://github.com/jackwener/opencli) |
| [opencli-reader](plugins/social-readers/skills/opencli-reader/) | Generic read-only fallback for 100+ [opencli](https://github.com/jackwener/opencli) adapters — Reddit, Eastmoney, Xueqiu, Bloomberg, Reuters, HackerNews, Substack, arXiv, and more |
| [telegram-reader](plugins/social-readers/skills/telegram-reader/) | Read-only Telegram channel reader via [tdl](https://github.com/iyear/tdl) |
| [twitter-reader](plugins/social-readers/skills/twitter-reader/) | Read-only Twitter/X research via [opencli](https://github.com/jackwener/opencli) |
| [yc-reader](plugins/social-readers/skills/yc-reader/) | Y Combinator company data via [yc-oss/api](https://github.com/yc-oss/api) |

### Data Providers (`finance-data-providers`)

External API data — sentiment via Adanos, Fintel short-interest/ownership intelligence, shareholder votes from SEC filings, Hormuz Strait monitoring, TradingView data via the desktop app, and Hyperliquid perp/spot reading.

| Skill | Description |
|---|---|
| [finance-sentiment](plugins/data-providers/skills/finance-sentiment/) | Stock sentiment research via Adanos Finance API — Reddit, X.com, news, Polymarket |
| [fintel-data](plugins/data-providers/skills/fintel-data/) | [Fintel](https://fintel.io) — short interest, borrow rates, short volume, fails-to-deliver, 13F institutional ownership, insider transactions, analyst targets, calendars — via REST API or official MCP server |
| [hormuz-strait](plugins/data-providers/skills/hormuz-strait/) | Strait of Hormuz monitoring — shipping, oil impact, insurance risk, crisis timeline |
| [shareholder-votes](plugins/data-providers/skills/shareholder-votes/) | S&P 500 director elections and say-on-pay votes from [ExecScout](https://github.com/Bortlesboat/execscout-data), with counts and links to the original filings |
| [tradingview-reader](plugins/data-providers/skills/tradingview-reader/) | Read-only TradingView desktop reader — quotes, full options chains with greeks/IV, expiries, watchlists, alerts, chart state, screenshots — via [opencli](https://github.com/jackwener/opencli) + CDP |
| [hyperliquid-reader](plugins/data-providers/skills/hyperliquid-reader/) | Read-only [Hyperliquid](https://app.hyperliquid.xyz) market-data reader — perp/spot markets, mids, funding (incl. cross-venue arb screen), order book, and candles — via [opencli](https://github.com/jackwener/opencli) + public info API |

### Startup Tools (`finance-startup-tools`)

Multi-perspective startup analysis frameworks for VC investors, job applicants, and founders.

| Skill | Description |
|---|---|
| [startup-analysis](plugins/startup-tools/skills/startup-analysis/) | Multi-perspective startup analysis — VC investor, job applicant, and CEO/founder viewpoints |

### UI Tools (`finance-ui-tools`)

Generative UI design system for interactive HTML/SVG widgets, using the host's renderer or standalone HTML in Codex.

| Skill | Description |
|---|---|
| [generative-ui](plugins/ui-tools/skills/generative-ui/) | Generative UI design system with native widget rendering and a standalone HTML fallback |

## Contributing

Contributions are welcome. [`AGENTS.md`](AGENTS.md) covers the repository layout, how to write a skill, and the checks CI runs; coding agents read the same file. The skills follow the [Agent Skills](https://agentskills.io) open standard.

## License

MIT
