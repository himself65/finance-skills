---
name: shareholder-votes
description: >
  Look up S&P 500 director elections and say-on-pay votes in SEC Form 8-K
  Item 5.07 via ExecScout. Use for annual meeting results, the least-supported
  nominee, votes withheld, and advisory votes on executive compensation.
  For who owns shares or traded them, use fintel-data.
---

# Shareholder votes

## Step 1. Identify the ballot

Resolve the issuer and ticker. If ambiguous, ask which company the user means.

| Question | Dataset | Unit |
| --- | --- | --- |
| Which nominee received the least support? | `directors` | One nominee at one meeting |
| How did shareholders vote on executive pay? | `pay` | One advisory vote at one meeting |

Use both for a meeting recap. Say-on-pay concerns the compensation of named executive officers. A vote on how often to hold that ballot is a separate proposal.

## Step 2. Check the counts and the filing

Run the [lookup](references/lookup.md) for the requested ticker and ballot. Use the latest meeting **in the returned data** unless the user specifies a date. Match dates before combining the two ballots. If coverage is missing, say which issuer or date is absent and look for the issuer's results filing on EDGAR. Missing data means the result is unknown.

Open the linked filing at Item 5.07. Match the meeting, nominee or proposal, voting class and counts. Keep separate electorates distinct. A withheld vote is different from an against vote. Use the issuer's wording for the outcome and check any resignation language before saying a director left.

If the filing differs from the extract, show the discrepancy and use the filing. If you cannot open it, identify the figures as unverified against the filing.

## Step 3. Respond to the User

Lead with the requested result, company and meeting date. Give the relevant counts, support percentage and its denominator. State whether abstentions and broker non-votes were excluded. Distinguish calculated support from the issuer's reported outcome. Credit [ExecScout](https://execscout.org) and link the original SEC filing for each meeting.
