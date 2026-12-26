# Mapping Strategies to Legs

`entry` is the net price per share of one unit: debit positive, credit negative. P&L per share = value of all legs − `entry`, plus stock P&L. The same rule covers debits and credits, so never negate or clip the value: a short spread has a negative value while it is open.

Strikes are listed in ascending order. "max" columns are per share, at expiry, with D = debit paid and C = credit received (both as positive numbers).

| Strategy | Legs (qty type strike) | Max profit | Max loss |
|---|---|---|---|
| Call debit spread | +1 call K1, −1 call K2 | K2−K1−D | D |
| Put debit spread | +1 put K2, −1 put K1 | K2−K1−D | D |
| Call credit spread | −1 call K1, +1 call K2 | C | K2−K1−C |
| Put credit spread | −1 put K2, +1 put K1 | C | K2−K1−C |
| Butterfly (calls or puts) | +1 K1, −2 K2, +1 K3 | K2−K1−D at K2 | D |
| Broken-wing put butterfly | same legs, unequal wings | at K2 | larger of the two sides; can exceed the debit or exist with a credit |
| Iron condor | +1 put K1, −1 put K2, −1 call K3, +1 call K4 | C | wider wing − C |
| Iron butterfly | condor with K2 = K3 | C at K2 | wing − C |
| Long straddle | +1 call K, +1 put K | unlimited | D at K |
| Long strangle | +1 put K1, +1 call K2 | unlimited | D between strikes |
| Covered call | `stock: 1`, −1 call K | K−basis+C | basis−C |
| Protective put | `stock: 1`, +1 put K | unlimited | basis−K+D |
| Short put | −1 put K | C | K−C |
| 1×N call ratio spread | +1 call K1, −N call K2 | at K2 | unlimited for N > 1 |
| Calendar | −1 K near expiry, +1 K far expiry | near K, model-dependent | about D |
| Diagonal | −1 near expiry, +1 far expiry at another strike | model-dependent | check the widget |

For anything else, list the legs as the user gave them.

## Checks before rendering

- The sign of `entry` matches the structure: a structure labelled "credit" has a negative `entry`.
- The widget's max profit and max loss match the table for single-expiry structures. A mismatch means a wrong leg sign, strike, or entry.
- Broker screens show some fills per contract or for the whole order. Divide to get per share of one unit.
- For covered positions, `entry` holds only the option premium and `basis` holds the share cost. Putting the net cost in both double-counts the premium.

## Edge cases

- **Calendars and diagonals**: the "expiry" curve is drawn at the nearest expiry. Expiring legs are worth intrinsic value, which can be a large obligation when a short leg is in the money, and later legs keep Black-Scholes value. The curve therefore moves with the later expiry's IV and there is no closed-form breakeven.
- **Separate IVs**: give each expiry its own IV when the user shows them. A calendar priced with one IV for both expiries can miss most of its edge or risk around earnings.
- **DTE slider with several expiries**: each expiry has its own slider. To simulate one day passing, move them all by one.
- **Dividends**: the engine has none. For a dividend payer or a long-dated index option, solving IV from the option's own price absorbs most of the error at current spot.
- **American options**: deep in-the-money puts, and calls just before an ex-dividend date, can be worth more than the model says and carry early-assignment risk.
- **Strikes entered out of order**: sort them and re-check which leg is long.
