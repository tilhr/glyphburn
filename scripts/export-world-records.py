"""Render a strict, bounded read-only export of the public Glyphburn score API."""
import json
import os
import re
import sys
import subprocess
from datetime import datetime, timezone
from urllib.parse import urlencode, urlsplit

MODES = ("cadet", "arcade", "ace")
RULESET = "cartridge-ranked-1"
MAX_RESPONSE = 65536

def endpoint(raw):
    parts = urlsplit(raw)
    if (parts.scheme != "https" or not parts.hostname or parts.port not in (None, 443)
        or parts.username or parts.password or parts.query or parts.fragment
        or not parts.hostname.endswith(".workers.dev") or parts.path not in ("", "/")):
        raise ValueError("Score source must be the dedicated public Workers HTTPS origin")
    return f"https://{parts.hostname}/leaderboard"

def integer(value, minimum, maximum):
    return type(value) is int and minimum <= value <= maximum

def checked(payload, mode):
    if not isinstance(payload, dict) or payload.get("mode") != mode or payload.get("version") != RULESET:
        raise ValueError("Unexpected board contract")
    rows = payload.get("records")
    if not isinstance(rows, list) or len(rows) > 20:
        raise ValueError("Expected a bounded top-20 list")
    order = []
    for row in rows:
        if not isinstance(row, dict) or not isinstance(row.get("initials"), str) or not re.fullmatch(r"[A-Z]{3}", row["initials"]):
            raise ValueError("Invalid initials")
        for key, minimum, maximum in [("score", 0, 10**9), ("wave", 1, 10000), ("ticks", 1, 10**7),
                                       ("recordedAt", 1577836800000, 4102444800000)]:
            if not integer(row.get(key), minimum, maximum):
                raise ValueError(f"Invalid {key}")
        for key, maximum in [("accuracy", 100), ("interceptions", 12000), ("bestStreak", 12000)]:
            if row.get(key) is not None and not integer(row[key], 0, maximum):
                raise ValueError(f"Invalid {key}")
        order.append((-row["score"], -row["wave"], row["ticks"], row["recordedAt"]))
    if order != sorted(order):
        raise ValueError("Unsorted standings")
    return rows

def fetch(base, mode):
    url = f"{base}?{urlencode({'mode': mode})}"
    result = subprocess.run(["curl", "--fail", "--silent", "--show-error", "--proto", "=https",
                             "--max-time", "15", "--max-filesize", str(MAX_RESPONSE),
                             "--header", "Accept: application/json",
                             "--write-out", "\n%{http_code} %{content_type}", url],
                            capture_output=True, check=True, timeout=17)
    body, _, metadata = result.stdout.rpartition(b"\n")
    if not metadata.startswith(b"200 application/json") or len(body) > MAX_RESPONSE:
        raise ValueError("Unexpected response status, type or size")
    return checked(json.loads(body), mode)

def render(base, boards):
    lines = ["# Glyphburn world records", "",
             "Public top 20 per difficulty. The live game reads the same scoreboard that generates this snapshot.",
             "A verified replay confirms game rules, not human-only play. A dash means the statistic was not recorded.", "",
             f"[Play Glyphburn](https://tilhr.github.io/glyphburn/) · [Live Arcade board]({base}?mode=arcade)", ""]
    for mode in MODES:
        lines += [f"## {mode.title()}", ""]
        rows = boards[mode]
        if not rows:
            lines += ["No verified runs yet.", ""]
            continue
        lines += ["| Rank | Initials | Score | Wave | Accuracy | Intercepted | Best streak | Recorded (UTC) |", "| ---: | :--- | ---: | ---: | ---: | ---: | ---: | :--- |"]
        for rank, row in enumerate(rows, 1):
            utc = datetime.fromtimestamp(row["recordedAt"] / 1000, timezone.utc).strftime("%Y-%m-%d %H:%M")
            accuracy = f"{row['accuracy']}%" if row.get("accuracy") is not None else "—"
            intercepted = row["interceptions"] if row.get("interceptions") is not None else "—"
            streak = row["bestStreak"] if row.get("bestStreak") is not None else "—"
            lines.append(f"| {rank} | {row['initials']} | {row['score']:,} | {row['wave']} | {accuracy} | {intercepted} | {streak} | {utc} |")
        lines.append("")
    return "\n".join(lines)

def main():
    base = endpoint(os.environ["GLYPHBURN_RECORDS_ORIGIN"])
    print(render(base, {mode: fetch(base, mode) for mode in MODES}), end="")

if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, subprocess.SubprocessError) as exc:
        print(f"Snapshot not updated: {exc}", file=sys.stderr)
        raise SystemExit(1)
