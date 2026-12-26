# Job Applicant Startup Evaluation Framework

Detailed framework for evaluating whether to join a startup as an employee. The core question: is the risk/reward tradeoff worth it compared to a safer, better-paying job at an established company?

Contents: financial stability · equity and compensation · career growth · culture · product and market risk · verdict

---

## 1. Financial Stability Assessment

### Runway & Funding

| Signal | Green | Yellow | Red |
|--------|-------|--------|-----|
| Last funding round | <12 months ago, healthy amount | 12-18 months ago | >18 months ago with no revenue growth |
| Runway | 18+ months | 12-18 months | <12 months |
| Investor support | Existing investors led or joined the latest round pro rata | New investors only, or a bridge/extension | Insiders passed, or no institutional backing |
| Revenue trend | Growing >50% YoY | Growing but slowing | Flat or declining |
| Burn trajectory | Decreasing burn multiple | Stable | Increasing burn, no revenue growth |

### How to research
- **SEC EDGAR Form D** — Free record of US raises, including unannounced ones
- **Crunchbase / PitchBook** — Funding history, investors, valuation (mostly behind logins)
- **LinkedIn headcount** — Is the team growing, flat, or shrinking?
- **Job postings** — Lots of openings = growth; few = maintenance mode; mass closings = trouble
- **News** — Recent layoffs, pivots, leadership changes
- **Glassdoor** — Employee reviews, especially recent ones mentioning "runway" or "funding"

### Questions to Ask in Interviews
- "What's your current runway?" (they should answer openly; evasion is a red flag)
- "When do you plan to raise next, and how's that process going?"
- "What's your revenue trajectory looking like?"
- "Has there been any restructuring or layoffs in the past year?"

---

## 2. Equity & Compensation Analysis

### Ask for these numbers

An offer that states only a share count cannot be valued. Ask for: fully diluted share count, grant type (ISO / NSO / RSU), strike price, latest 409A value and its date, last preferred price, total liquidation preferences and whether any are above 1x or participating, post-termination exercise window, and acceleration terms.

### What the equity could pay

Common holders are paid after investors. With standard 1x non-participating preferred, investors take the larger of their preference and their as-converted share, so the preference only bites in low exits. Do not subtract it from every scenario.

```python
def common_payout(exit_value, prefs, investor_pct, my_pct, strike_cost, participating=False):
    """All amounts in dollars. investor_pct and my_pct are fully diluted ownership at exit."""
    if participating:
        pool = max(0, exit_value - prefs) * (1 - investor_pct)
    else:  # investors take the larger of their preference and their as-converted share
        pool = exit_value - max(min(prefs, exit_value), exit_value * investor_pct)
    return max(0, pool * my_pct / (1 - investor_pct) - strike_cost)

my_pct = 0.002 * (1 - 0.18) * (1 - 0.15)      # illustrative: 0.20% grant after two more rounds
for exit_value in (50e6, 150e6, 600e6):
    print(exit_value, round(common_payout(exit_value, 80e6, 0.55, my_pct, 20_000)))
```

This treats all preferred as one class; with stacked seniority or several conversion prices, model each series.

- **Dilution:** use the round medians in `vc-framework.md`, plus option-pool top-ups.
- **Scenarios:** always include zero, a sale below the preference stack, a sale near the last valuation, and one large outcome. Weight them explicitly and say the weights are judgment. Most venture-backed companies do not return investors' capital in full, so zero or near zero is usually the most likely single outcome.
- **Valuation:** the headline preferred price overstates common stock. Start from the 409A value for today's worth.

### US option and tax traps (as of December 2026; general information, not tax advice)

- **Exercise window:** ISOs must be exercised within 3 months of leaving to keep ISO treatment. Some companies extend the window, but the options then become NSOs.
- **ISO exercise and hold:** the spread counts for AMT, so tax can be due on shares that cannot be sold.
- **Early exercise:** an 83(b) election must be filed within 30 days of exercise, with no extension.
- **QSBS (Section 1202):** the holding period starts at exercise, not at grant. For stock acquired after July 4, 2025, 50% / 75% / 100% of gain is excludable after 3 / 4 / 5 years, up to the larger of $15M or 10x basis, if the company had gross assets of $75M or less at issuance (both limits indexed) ([Holland & Knight](https://www.hklaw.com/en/insights/publications/2025/07/one-big-beautiful-bill-act-increases-tax-benefits-for-qualified-small)). Older stock needs more than 5 years.
- **Double-trigger RSUs:** they vest only after a liquidity event, and may expire if none happens in time.

### Compensation Benchmarking

| Factor | How to think about it |
|--------|----------------------|
| Cash below market | Expect 10-30% below big-tech base salary; more than that is a red flag |
| Equity as gap-filler | Equity should more than compensate for the cash gap in an expected-value sense |
| Total comp comparison | Compare total expected comp (cash + equity expected value) against big-tech offers |
| Startup risk premium | You should expect meaningfully higher total comp potential to justify the risk, illiquidity, and extra work |

---

## 3. Career Growth Assessment

### Signals of Good Growth Potential

| Signal | What to look for |
|--------|-----------------|
| Role scope | Will you own significant areas, or be a cog? Early employees get outsized scope |
| Learning velocity | Are you working with people better than you in key areas? |
| Mentorship | Is there someone senior in your function? Or are you building from scratch? |

### When Startup Experience Is Most Valuable
- Early in career (first 5-7 years): maximum learning, acceptable risk
- When switching functions: startups let you wear many hats
- When building founder skills: closest thing to founding without the risk
- When the startup's domain aligns with your long-term career direction

### When It's Less Valuable
- Deep specialization needed: big companies have more depth
- Financial obligations (mortgage, family): startup risk may not be appropriate
- Late career with established reputation: incremental resume value is lower

---

## 4. Culture & Work-Life Signals

### Positive Signals
- Founders are transparent about challenges, not just hype
- Employee tenure is reasonable (2+ years for early employees)
- Clear values that show up in decision-making, not just a poster
- Engineers/ICs have voice in product direction
- Reasonable on-call and work hours expectations

### Red Flags
- Glassdoor reviews consistently mention burnout, toxicity, or chaos
- "We're a family" language combined with 60+ hour expectations
- High turnover in leadership positions
- Founders talk about "crushing it" but can't articulate product strategy
- No clear onboarding process or role definition
- "We work hard and play hard" as a substitute for compensation

### Questions to Ask
- "What does a typical week look like for someone in this role?"
- "Tell me about someone who was recently promoted — what did they do?"
- "What's the biggest challenge the team is facing right now?"
- "How does the company handle disagreements between founders/leadership?"
- "What's the on-call rotation like?" (for engineering)

---

## 5. Product & Market Risk

### Assessing from the Outside

| Signal | How to check |
|--------|-------------|
| Product quality | Try the product yourself. Is it good? Would you use it? |
| Customer sentiment | Check G2, Capterra, Product Hunt, Twitter/X, Reddit |
| Competitor landscape | Who else does this? Is the market crowded or greenfield? |
| Platform dependency | Does the product depend on a platform that could cut them off or compete? |
| Technical risk | Is the product technically hard (moat) or could it be replicated quickly? |

---

## 6. Verdict Framework

### Scoring

Rate each area 1-5:

| Area | Weight |
|------|--------|
| Financial stability | 25% |
| Equity upside potential | 20% |
| Career growth | 25% |
| Culture & work-life | 15% |
| Product & market risk | 15% |

### Verdict Scale

| Verdict | Meaning |
|---------|---------|
| **Strong Join** | Compelling across most dimensions — take this job |
| **Lean Join** | Good opportunity with manageable risks, worth considering |
| **Lean Pass** | Meaningful concerns; only join if you have a specific reason (learning, network, passion for the problem) |
| **Strong Pass** | Significant financial risk, poor equity setup, or cultural red flags — look elsewhere |
