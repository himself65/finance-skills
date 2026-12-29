"""Read US financial statements with an inclusive first-disclosure cutoff."""

import argparse
import json
import os
import re
from datetime import date, datetime
from http.client import HTTPException, HTTPSConnection
from urllib.parse import urlencode


def fetch(symbol, cutoff, statement, period):
    if not re.fullmatch(r"[A-Z][A-Z0-9.-]{0,14}\.US", symbol):
        raise ValueError("Use a US symbol such as AAPL.US")
    key = os.environ.get("SOSO_API_KEY", "").strip()
    if not key or not key.isascii() or not key.isprintable():
        raise ValueError("Configure SOSO_API_KEY locally before requesting statements")
    query = urlencode({
        "known_as_of": cutoff.isoformat(), "statement": statement, "period": period,
    })
    path = f"/openapi/v3/parties/{symbol}/financials?{query}"
    conn = HTTPSConnection("openapi.sosovalue.com", timeout=15)
    try:
        conn.request("GET", path, headers={"x-soso-api-key": key})
        response = conn.getresponse()
        if response.status != 200:
            raise ValueError(f"Statement request failed (HTTP {response.status})")
        return json.load(response)
    except (HTTPException, OSError, json.JSONDecodeError, UnicodeError):
        raise ValueError("Could not read the statement response") from None
    finally:
        conn.close()


def _day(value):
    """Keep the date as supplied, including for timestamps with a UTC offset."""
    if not isinstance(value, str):
        raise ValueError
    return datetime.fromisoformat(value.replace("Z", "+00:00")).date()


def screen(payload, cutoff):
    """Keep dated rows only. A period end cannot establish public availability."""
    if not isinstance(payload, dict) or str(payload.get("code")) != "0":
        raise ValueError("The provider returned an API error")
    data = payload.get("data")
    if not isinstance(data, dict) or not isinstance(data.get("statements"), list):
        raise ValueError("Missing data.statements")
    eligible = []
    excluded = {"unverified": 0, "after_cutoff": 0}
    for row in data["statements"]:
        try:
            fiscal = date.fromisoformat(row["fiscal_date"])
            known = _day(row["known_at"])
            reported = _day(row["reported_at"]) if row.get("reported_at") else known
            if min(known, reported) < fiscal or not isinstance(row.get("line_items"), dict):
                raise ValueError
        except (KeyError, TypeError, ValueError):
            excluded["unverified"] += 1
            continue
        if max(known, reported) > cutoff:
            excluded["after_cutoff"] += 1
            continue
        eligible.append(row)
    return {
        "cutoff": cutoff.isoformat(),
        "statements": sorted(eligible, key=lambda r: date.fromisoformat(r["fiscal_date"]), reverse=True),
        "excluded": excluded,
        "warnings": payload.get("warnings", []),
        "limitation": "First-disclosure screen only. Values can include later restatements.",
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("symbol", type=str.upper, help="US symbol, e.g. AAPL.US")
    parser.add_argument("--as-of", type=date.fromisoformat, required=True)
    parser.add_argument("--statement", choices=["income", "balance", "cashflow"], default="income")
    parser.add_argument("--period", choices=["quarterly", "yearly"], default="quarterly")
    args = parser.parse_args()
    try:
        payload = fetch(args.symbol, args.as_of, args.statement, args.period)
        result = screen(payload, args.as_of)
        print(json.dumps({"symbol": args.symbol, **result}, allow_nan=False))
    except ValueError as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
