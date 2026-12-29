"""Exercise the disclosure screen without a network connection or credentials."""

import io
import json
import os
import runpy
import sys
import unittest
from contextlib import redirect_stderr, redirect_stdout
from datetime import date
from pathlib import Path
from unittest.mock import patch

SKILL = Path(__file__).resolve().parents[2] / "plugins/data-providers/skills/sosovalue-financials"
SCRIPT = SKILL / "scripts/statements.py"
screen = runpy.run_path(str(SCRIPT))["screen"]
CUTOFF = date(2025, 5, 1)
ROW = {"fiscal_date": "2025-03-31", "known_at": "2025-05-01", "line_items": {"revenue": 0}}


def response(*rows):
    return {"code": 0, "data": {"statements": list(rows)}, "warnings": ["Revisions possible"]}


class DisclosureTests(unittest.TestCase):
    def test_cutoff_uses_availability_and_preserves_zero_and_warnings(self):
        payload = response(
            dict(ROW, known_at="2025-05-02"), dict(ROW, reported_at="2025-05-02"),
            dict(ROW, known_at=None), dict(ROW, known_at="invalid"), ROW,
        )
        result = screen(payload, CUTOFF)
        self.assertEqual(result["statements"], [ROW])
        self.assertEqual(result["excluded"], {"unverified": 2, "after_cutoff": 2})
        self.assertEqual(result["warnings"], payload["warnings"])

    def test_sort_periods_and_preserve_calendar_day(self):
        older = dict(ROW, fiscal_date="2024-12-31", known_at="2025-02-03")
        newer = dict(ROW, known_at="2025-05-01T21:00:00-04:00")
        self.assertEqual(screen(response(older, newer), CUTOFF)["statements"], [newer, older])

    def test_empty_results_and_api_failures_are_distinct(self):
        self.assertEqual(screen(response(), CUTOFF)["statements"], [])
        for payload in ({"code": 400003}, {"code": 0, "data": {}}, {"data": {"statements": []}}):
            with self.assertRaises(ValueError):
                screen(payload, CUTOFF)

    def invoke(self, symbol="AAPL.US", *args):
        args = [str(SCRIPT), symbol, "--as-of", "2025-05-01", *args]
        with patch.object(sys, "argv", args), redirect_stdout(io.StringIO()) as out:
            runpy.run_path(str(SCRIPT), run_name="__main__")
            return json.loads(out.getvalue())

    @patch("http.client.HTTPSConnection")
    @patch.dict(os.environ, {"SOSO_API_KEY": "test-only"})
    def test_cli(self, connection):
        reply = connection.return_value.getresponse.return_value
        reply.status = 200
        reply.read.return_value = json.dumps(response(ROW)).encode()
        result = self.invoke("aapl.us", "--statement", "cashflow", "--period", "yearly")
        self.assertEqual(result["statements"], [ROW])
        connection.assert_called_once_with("openapi.sosovalue.com", timeout=15)
        connection.return_value.request.assert_called_once_with(
            "GET", "/openapi/v3/parties/AAPL.US/financials?known_as_of=2025-05-01&statement=cashflow&period=yearly",
            headers={"x-soso-api-key": "test-only"},
        )
        connection.return_value.close.assert_called_once()

    @patch("http.client.HTTPSConnection")
    def test_missing_key_and_invalid_symbol_do_not_connect(self, connection):
        for env, ticker in [({}, "AAPL.US"), ({"SOSO_API_KEY": "test-only"}, "../bad.US")]:
            with patch.dict(os.environ, env, clear=True), redirect_stderr(io.StringIO()), self.assertRaises(SystemExit):
                self.invoke(ticker)
        connection.assert_not_called()

    @patch("http.client.HTTPSConnection")
    @patch.dict(os.environ, {"SOSO_API_KEY": "test-only"})
    def test_no_redirect_or_error_body_disclosure(self, connection):
        reply = connection.return_value.getresponse.return_value
        reply.status = 302
        with redirect_stderr(io.StringIO()) as err, self.assertRaises(SystemExit):
            self.invoke()
        self.assertIn("HTTP 302", err.getvalue())
        self.assertNotIn("test-only", err.getvalue())
        reply.read.assert_not_called()
        connection.return_value.request.assert_called_once()
