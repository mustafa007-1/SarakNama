import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import update_rescue as u  # noqa: E402

BACK = {v: k for k, v in {"Gujranawala": "Gujranwala", "D.G. Khan": "Dera Ghazi Khan", "Jehlum": "Jhelum", "M.B. Din": "Mandi Bahauddin"}.items()}


def page(table, to="30/11/2026", total=None):
    total = total or [sum(v[i] for v in table.values()) for i in (0, 1)]
    row = lambda n, v: f"<tr><td>{n}</td><td>{v[0]}</td><td> {v[1]} </td><td>1</td></tr>"  # noqa: E731
    return (f"<p>From 10/10/2004\n To {to}</p><table><tr><th>District</th><th>Emergency Calls</th><th>Road Accidents</th><th>Medical</th></tr>"
            + "".join(row(BACK.get(k, k), v) for k, v in table.items()) + row("Total", total) + "</table>")


class Rescue(unittest.TestCase):
    def setUp(self):
        self.day, self.table = u.read_snapshots()[-1]

    def test_reads_the_page(self):
        self.assertEqual(u.parse(page(self.table, self.day.strftime("%d/%m/%Y"))), (self.day, self.table))

    def test_refuses_a_page_that_does_not_add_up(self):
        with self.assertRaises(ValueError):
            u.parse(page(self.table, total=[1, 2]))
        short = dict(self.table)
        short.pop("Lahore")
        with self.assertRaises(ValueError):
            u.parse(page(short))
        with self.assertRaises(ValueError):
            u.parse("<p>Service unavailable</p>")

    def test_refuses_totals_that_shrink_and_keeps_known_dates(self):
        keep = u.SNAPSHOTS
        with tempfile.TemporaryDirectory() as folder:
            u.SNAPSHOTS = Path(folder)
            try:
                self.assertTrue(u.save(date(2030, 1, 31), self.table))
                self.assertFalse(u.save(date(2030, 1, 31), self.table))
                with self.assertRaises(ValueError):
                    u.save(date(2030, 2, 28), {**self.table, "Lahore": (1, 1)})
            finally:
                u.SNAPSHOTS = keep

    def test_every_saved_snapshot_is_whole_and_grows(self):
        snaps = u.read_snapshots()
        for _, s in snaps:
            self.assertEqual(set(s), set(u.population()))
        for (_, a), (_, b) in zip(snaps, snaps[1:]):
            self.assertTrue(all(b[k][i] >= a[k][i] for k in a for i in (0, 1)))

    def test_known_month(self):
        """30 November minus 31 October 2026, from the totals printed on the two pages."""
        snaps = {str(d): s for d, s in u.read_snapshots()}
        month = sum(snaps["2026-11-30"][k][1] - snaps["2026-10-31"][k][1] for k in snaps["2026-11-30"])
        self.assertEqual(month, 5278398 - 5234822)

    def test_population_is_the_census_total(self):
        self.assertEqual(sum(u.population().values()), 127_688_922)


if __name__ == "__main__":
    unittest.main()
