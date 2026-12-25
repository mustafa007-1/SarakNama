"""Reads the district table on rescue.gov.pk and keeps one snapshot per report date.

    python scripts/update_rescue.py           read the page, then build web/public/data/districts.json
    python scripts/update_rescue.py --build   only build the file from the saved snapshots

The page shows totals since October 2004. Two snapshots, taken apart, give what happened in between.
Only the standard library is used.
"""
from __future__ import annotations

import csv
import json
import re
import sys
import urllib.request
from datetime import date
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOTS = ROOT / "data/snapshots"
OUT = ROOT / "web/public/data/districts.json"
PAGE = "https://www.rescue.gov.pk/performance.aspx"
NAMES = {"gujranawala": "Gujranwala", "d.g. khan": "Dera Ghazi Khan", "jehlum": "Jhelum", "m.b. din": "Mandi Bahauddin"}


class Rows(HTMLParser):
    """Every table row on the page, as a list of cell texts."""

    def __init__(self):
        super().__init__()
        self.rows, self.row, self.cell, self.text = [], None, None, []

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.row = []
        elif tag in ("td", "th") and self.row is not None:
            self.cell = []

    def handle_data(self, data):
        self.text.append(data)
        if self.cell is not None:
            self.cell.append(data)

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None and self.row is not None:
            self.row.append(" ".join("".join(self.cell).split()))
            self.cell = None
        elif tag == "tr" and self.row:
            self.rows.append(self.row)
            self.row = None


def population() -> dict[str, int]:
    with open(ROOT / "data/curated/population_2023.csv", encoding="utf-8") as f:
        return {r["district"]: int(r["people"]) for r in csv.DictReader(f)}


def parse(html: str) -> tuple[date, dict[str, tuple[int, int]]]:
    """The report date and {district: (emergencies, road crashes)}. Raises if anything looks wrong."""
    page = Rows()
    page.feed(html)
    found = re.search(r"To\s+(\d{1,2})/(\d{1,2})/(\d{4})", " ".join(" ".join(page.text).split()))
    if not found:
        raise ValueError("no report date on the page")
    day = date(int(found[3]), int(found[2]), int(found[1]))
    known, table, total = population(), {}, None
    number = lambda s: int(s.replace(",", ""))  # noqa: E731
    head = next((r for r in page.rows if len(r) > 2 and r[0] == "District"), None)
    if not head or head[1:3] != ["Emergency Calls", "Road Accidents"]:
        raise ValueError("the table has a new layout")
    for r in page.rows:
        if len(r) != len(head) or not re.fullmatch(r"[\d,]+", r[1]):
            continue
        name = NAMES.get(r[0].lower(), r[0])
        if name == "Total":
            total = number(r[1]), number(r[2])
        elif name in known:
            table[name] = number(r[1]), number(r[2])
        else:
            raise ValueError(f"unknown district {name!r}")
    if set(table) != set(known):
        raise ValueError(f"districts missing: {sorted(set(known) - set(table))}")
    if total != tuple(sum(v[i] for v in table.values()) for i in (0, 1)):
        raise ValueError("the districts do not add up to the printed total")
    return day, table


def read_snapshots() -> list[tuple[date, dict[str, tuple[int, int]]]]:
    out = []
    for path in sorted(SNAPSHOTS.glob("*.csv")):
        with open(path, encoding="utf-8") as f:
            out.append((date.fromisoformat(path.stem), {r["district"]: (int(r["emergencies"]), int(r["road_crashes"])) for r in csv.DictReader(f)}))
    return out


def save(day: date, table: dict[str, tuple[int, int]]) -> bool:
    """Writes a new snapshot. Totals can only grow, so a smaller number means a broken page."""
    path = SNAPSHOTS / f"{day}.csv"
    if path.exists():
        return False
    earlier = [s for d, s in read_snapshots() if d < day]
    if earlier and any(table[k][i] < earlier[-1][k][i] for k in table for i in (0, 1)):
        raise ValueError("a total went down since the last snapshot")
    lines = [f"{k},{a},{b}" for k, (a, b) in sorted(table.items())]
    path.write_text("\n".join(["district,emergencies,road_crashes", *lines]) + "\n", encoding="utf-8")
    return True


def build() -> dict:
    snaps, people = read_snapshots(), population()
    # The latest period: back from the newest snapshot to the closest one at least 25 days older, so a rate is never built on a few days.
    end, now = snaps[-1]
    start, then = next(((d, s) for d, s in reversed(snaps[:-1]) if (end - d).days >= 25), snaps[0])
    days = (end - start).days
    rows = []
    for k in sorted(people):
        crashes, calls = now[k][1] - then[k][1], now[k][0] - then[k][0]
        rows.append({"id": k, "people": people[k], "crashes": crashes, "calls": calls, "perDay": round(crashes / days, 1),
                     "rate": round(crashes / people[k] * 100_000 * 30 / days, 1), "share": round(crashes / calls, 4), "since2004": now[k][1]})
    total = {"people": sum(people.values()), "crashes": sum(r["crashes"] for r in rows), "calls": sum(r["calls"] for r in rows), "since2004": sum(r["since2004"] for r in rows)}
    total |= {"perDay": round(total["crashes"] / days, 1), "rate": round(total["crashes"] / total["people"] * 100_000 * 30 / days, 1), "share": round(total["crashes"] / total["calls"], 4)}
    history = [{"from": str(a), "to": str(b), "days": (b - a).days, "crashes": sum(y[k][1] - x[k][1] for k in people)} for (a, x), (b, y) in zip(snaps, snaps[1:])]
    data = {"from": str(start), "to": str(end), "days": days, "punjab": total, "districts": rows, "history": history}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
    return data


if __name__ == "__main__":
    if "--build" not in sys.argv:
        request = urllib.request.Request(PAGE, headers={"User-Agent": "SarakNama/1.0 (+https://github.com/mustafa007-1/SarakNama)"})
        with urllib.request.urlopen(request, timeout=60) as reply:
            day, table = parse(reply.read().decode("utf-8", "replace"))
        print(f"report date {day}:", "saved" if save(day, table) else "already saved")
    d = build()
    print(f"{d['from']} to {d['to']}: {d['punjab']['crashes']:,} road crashes in Punjab, {d['punjab']['perDay']:,} a day")
