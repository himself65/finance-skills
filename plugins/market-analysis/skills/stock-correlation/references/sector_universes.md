# Dynamic Peer Universe Construction

Build the peer universe at runtime so new listings and renames are picked up. Checked with yfinance 1.9.0 on 2026-12-26.

## Industry screen, then sector

The screener accepts both `industry` and `sector`, but it spells some industries differently from `info["industry"]` (`Software - Infrastructure` there, an em dash without spaces here), so the code matches on letters only.

```python
import yfinance as yf
from yfinance import EquityQuery

VALID = EquityQuery("eq", ["region", "us"]).valid_values["industry"]
_key = lambda s: "".join(c for c in s.lower() if c.isalnum())
INDUSTRIES = {_key(n): n for names in VALID.values() for n in names}

def screen_us(field, value, min_cap=1e9, size=20):
    if field == "industry":
        if _key(value) not in INDUSTRIES:
            raise ValueError(f"unknown industry {value!r}; see INDUSTRIES.values()")
        value = INDUSTRIES[_key(value)]
    q = EquityQuery("and", [
        EquityQuery("eq", [field, value]),
        EquityQuery("eq", ["region", "us"]),
        EquityQuery("gt", ["intradaymarketcap", min_cap]),
        EquityQuery("is-in", ["exchange", "NMS", "NYQ", "NGM", "NCM", "ASE"]),
    ])
    res = yf.screen(q, size=size, sortField="intradaymarketcap", sortAsc=False)
    return {x["symbol"]: x.get("shortName", "") for x in res.get("quotes", [])}

def build_peer_universe(symbol, extra_industries=(), min_cap=1e9):
    """Returns {ticker: company name}, without the target."""
    info = yf.Ticker(symbol).info
    industry, sector = info.get("industry"), info.get("sector")
    peers = screen_us("industry", industry, min_cap) if industry else {}
    for name in extra_industries:
        peers.update(screen_us("industry", name, min_cap, size=10))
    if len(peers) < 10 and sector:
        peers.update(screen_us("sector", sector, min_cap, size=25))
    peers.pop(symbol, None)
    return peers
```

- `VALID` lists the industry names grouped by sector; pick `extra_industries` from it.
- For a small-cap target, lower `min_cap` (e.g. `2e8`); otherwise all its peers are much larger companies.
- Results are sorted by market cap, so `size` cuts off the small end.

## Adjacent industries

Choose `extra_industries` from the target's `longBusinessSummary`. Examples with Yahoo's industry names:

| Target | Add |
|---|---|
| Chip designer (Semiconductors) | Semiconductor Equipment & Materials |
| Optical networking such as LITE (Communication Equipment) | Scientific & Technical Instruments, Electronic Components |
| Cloud platform | Information Technology Services, Computer Hardware |
| EV maker (Auto Manufacturers) | Auto Parts, Electrical Equipment & Parts |

Add named suppliers, customers, or an ETF by hand where the link crosses industries. Keep the total at roughly 15-40.

## Benchmarks

Correlation with a few ETFs quickly shows a stock's main driver, and they are the fallback when the screener is rate-limited: SPY, QQQ, IWM, SMH, and the sector ETFs XLK, XLF, XLE, XLV, XLI, XLP, XLU, XLY, XLC, XLRE, XLB.
