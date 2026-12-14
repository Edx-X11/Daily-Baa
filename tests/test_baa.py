import subprocess
import sys
import unittest
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from daily_baa import Game, daily_number, puzzle_number, share_text  # noqa: E402


class Daily(unittest.TestCase):
    def test_numbers_match_the_shared_file(self):
        n = 0
        for line in (ROOT / "spec" / "daily-numbers.tsv").read_text().splitlines():
            if line and not line.startswith("#"):
                d, want = line.split("\t")
                self.assertEqual(int(want), daily_number(date.fromisoformat(d)), d)
                n += 1
        self.assertEqual(n, 400)

    def test_puzzle_numbers(self):
        self.assertEqual(puzzle_number(date(2026, 12, 14)), 1)
        self.assertEqual(puzzle_number(date(2027, 1, 1)), 19)


class Rules(unittest.TestCase):
    def test_hints_narrow_the_field(self):
        g = Game("practice", answer=42)
        self.assertEqual(g.guess(50), "high")
        self.assertEqual((g.lo, g.hi), (1, 49))
        self.assertEqual(g.guess(30), "low")
        self.assertEqual((g.lo, g.hi), (31, 49))
        self.assertEqual(g.guess(50), "repeat")
        self.assertEqual(g.guess(0), "outside")
        self.assertEqual(g.guess(101), "outside")
        self.assertEqual(g.left, 4, "repeats and outside guesses are free")
        self.assertEqual(g.guess(42), "win")
        self.assertTrue(g.won and g.over)
        with self.assertRaises(ValueError):
            g.guess(1)

    def test_losing(self):
        g = Game("daily", day=date(2026, 12, 15), answer=7)
        for n in (100, 90, 80, 70, 60, 50):
            g.guess(n)
        self.assertTrue(g.over)
        self.assertFalse(g.won)
        self.assertEqual(share_text(g), "Daily Baa #2 X/6\n⬇️⬇️⬇️⬇️⬇️⬇️❌\nguess.etworks.xyz")

    def test_share_never_shows_numbers(self):
        g = Game("daily", day=date(2026, 12, 14), answer=63)
        for n in (50, 75, 62, 63):
            g.guess(n)
        text = share_text(g)
        self.assertEqual(text, "Daily Baa #1 4/6\n⬆️⬇️⬆️🐑\nguess.etworks.xyz")
        for n in ("50", "75", "62", "63"):
            self.assertNotIn(n, text.split("\n")[1])

    def test_classic_is_the_original(self):
        g = Game("classic", answer=4)
        self.assertEqual((g.low, g.high, g.max_guesses), (1, 6, 3))
        self.assertEqual(g.guess(7), "outside")
        self.assertEqual(g.guess(4), "win")


class Terminal(unittest.TestCase):
    def play(self, *args, keys=""):
        return subprocess.run([sys.executable, "main.py", "--plain", *args], cwd=ROOT, input=keys, capture_output=True, text=True)

    def test_daily_round(self):
        answer = daily_number(date(2026, 12, 20))
        r = self.play("--date", "2026-12-20", keys=f"abc\n500\n{answer}\n")
        self.assertEqual(r.returncode, 0)
        self.assertIn("Type a whole number", r.stdout)
        self.assertIn("The field only goes from 1 to 100", r.stdout)
        self.assertIn(f"Found it in 1: it was {answer}.", r.stdout)
        self.assertIn("Daily Baa #7 1/6", r.stdout)

    def test_quitting(self):
        r = self.play("--classic", keys="")
        self.assertEqual(r.returncode, 0)
        self.assertIn("Bye!", r.stdout)


if __name__ == "__main__":
    unittest.main()
