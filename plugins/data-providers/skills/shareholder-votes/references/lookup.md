# Check a shareholder ballot

Set `ticker` and `ballot` in this Python 3 example. The files are rolling snapshots. The meeting date determines which result you have.

```python
import csv
import io
import json
from urllib.request import urlopen

ticker, ballot = "AOS", "directors"
files = {"directors": "director-votes.csv", "pay": "say-on-pay.csv"}
base = "https://raw.githubusercontent.com/Bortlesboat/execscout-data/main/data/sp500/"
with urlopen(base + files[ballot], timeout=20) as response:
    reader = csv.DictReader(io.TextIOWrapper(response, encoding="utf-8-sig", newline=""))
    rows = [row for row in reader if row["ticker"] == ticker.strip().upper()]

fields = ["for", "against"]
if ballot == "directors":
    fields.append("withheld")

for row in rows:
    counts = {key: int(row[key]) for key in fields if row[key] != ""}
    total = sum(counts.values())
    if "for" not in counts or len(counts) < 2 or min(counts.values()) < 0 or total <= 0:
        raise ValueError("Incomplete or invalid counts. Check the filing.")
    support = 100 * counts["for"] / total
    if not abs(support - float(row["support"])) <= 0.00005:
        raise ValueError("Support differs from the published figure. Check the filing.")
    row["denominator"] = total
    row["calculated_pct"] = support

rows.sort(key=lambda row: (row["meeting"], row["calculated_pct"]))
print(json.dumps(rows, indent=2))
```

The [source schema](https://github.com/Bortlesboat/execscout-data/blob/main/SCHEMA.md) defines support as votes for divided by votes for plus against, including withheld votes for directors. Abstentions and broker non-votes are outside this denominator. A blank field stays blank in the output. The tolerance allows rounding to four decimal places.

Read `[]` as no matching ballot in this file. If the check fails, inspect the linked vote table before giving a number. The extract has no voting-class column. Use the filing to group nominees before comparing them.
