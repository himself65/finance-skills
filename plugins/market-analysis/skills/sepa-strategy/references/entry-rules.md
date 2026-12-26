# Entry Point Rules

"Specific Entry Point" is the core of the SEPA name. This isn't about "looks roughly good, let's buy" — it's about entering at a very specific price level with defined risk.

## The Pivot Point

Below the pivot, supply equals or exceeds demand. Above the pivot, demand overwhelms remaining supply. The pivot is not just a technical resistance level — it is the true supply/demand inflection point.

The pivot point = the highest price within the consolidation pattern (VCP, cup-handle, flat base, etc.).

## Buy Zone: Pivot to +5%

- **Valid entry window**: From the pivot price to 5% above the pivot
- **Beyond +5%**: Do NOT enter. The logical stop under the base is now further away and the remaining upside is smaller, so reward/risk deteriorates.
- **Missed it?** Wait for the next consolidation and breakout. There will be another opportunity.

## Volume Confirmation

| Breakout Volume vs 20-Day Average | Interpretation |
|---|---|
| ≥ 2.0x | Strong institutional buying — high confidence |
| ≥ 1.5x | Standard confirmation — normal entry |
| 1.2x – 1.5x | Marginal — enter with caution, tight stop |
| < 1.2x | Insufficient — high probability of false breakout, avoid |

## True Breakout vs False Breakout

### True Breakout Characteristics
- Breakout-day volume is a significant spike (≥ 1.5x average)
- Stock closes near the day's high (strong buying into the close)
- Volume Dry-Up preceded the breakout (supply was exhausted)
- Follow-through: stock continues higher the next day/week
- The breakout candle is decisive — large body, small upper wick

### False Breakout Characteristics
- Volume is weak (below or barely at average)
- Stock touches the pivot but closes back below it
- No VDU preceded the attempt (sellers still present)
- Stock falls back into the consolidation range within days
- Long upper wick on the breakout candle (rejection at resistance)

## Alternative Entry: Pocket Pivot (Advanced)

For experienced traders, the pocket pivot allows earlier entry during the consolidation phase:

- **Trigger**: On an up day during consolidation, the day's volume exceeds the volume of any down day in the previous 10 sessions
- **Entry point**: Near the 10MA or 20MA within the consolidation
- **Stop**: 1-2% below the pocket pivot day's low (tighter than standard)
- **Risk**: Higher skill requirement, more subjective judgment
- **Benefit**: Earlier entry = lower cost basis = better risk/reward if the breakout subsequently succeeds

Pocket pivots are appropriate for traders with experience reading volume patterns. Beginners should stick with the standard pivot point breakout.

## Five Entry Rules (Iron Laws)

1. **Buy within 0-5% of the pivot point** — the only reasonable entry window
2. **Never chase beyond 5% above the pivot** — missed opportunity, wait for next one
3. **Never enter during consolidation without a pocket pivot signal** — you'll likely get stopped out during the next contraction
4. **Be cautious if breakout volume is below 1.5x average** — the biggest warning sign for false breakouts
5. **Avoid entering within 2 weeks of an earnings report** — earnings are binary events; even perfect setups can gap down on a miss

## Risk/Reward Validation

Before placing any trade, calculate:

```
Reward/Risk Ratio = (Target Price − Entry Price) / (Entry Price − Stop Price)
```

- **Minimum**: 2:1 (e.g., risk $3.50 to make $7.00)
- **Preferred**: 3:1 or better
- **If < 2:1**: Do not take the trade. At a 50% win rate the break-even ratio is 1:1 before slippage, so 2:1 is the margin for a lower win rate, gaps, and partial exits.

Example: Buy at $50, stop at $46.50, target at $57.50
- Risk = $50 − $46.50 = $3.50
- Reward = $57.50 − $50 = $7.50
- Ratio = $7.50 / $3.50 = **2.14:1** to the final target
- With the staged exits in `position-sizing.md` (half at +8%, the rest at +15%), blended reward = $5.75, or **1.64:1**. Report both
