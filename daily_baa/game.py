"""The rules, shared with the website (site/static/baa.js) and checked against spec/daily-numbers.tsv.

Daily: the number for a date is the first 4 bytes of SHA-256("daily-baa:" + ISO date), big-endian, mod 100, plus 1.
Puzzle #1 was 14 December 2026.
"""
import hashlib
import random
from datetime import date

LAUNCH = date(2026, 12, 14)
MODES = {
    "daily": {"low": 1, "high": 100, "guesses": 6, "name": "Daily Baa"},
    "practice": {"low": 1, "high": 100, "guesses": 6, "name": "Practice"},
    "classic": {"low": 1, "high": 6, "guesses": 3, "name": "Classic"},
}


def daily_number(day):
    digest = hashlib.sha256(f"daily-baa:{day.isoformat()}".encode()).digest()
    return int.from_bytes(digest[:4], "big") % 100 + 1


def puzzle_number(day):
    return (day - LAUNCH).days + 1


class Game:
    """One round. guess() returns 'low', 'high', 'win', 'repeat' or 'outside'; the last two don't use a guess."""

    def __init__(self, mode="daily", day=None, answer=None, rng=None):
        self.mode = mode
        rules = MODES[mode]
        self.low, self.high, self.max_guesses = rules["low"], rules["high"], rules["guesses"]
        self.day = day or date.today()
        if answer is not None:
            self.answer = answer
        elif mode == "daily":
            self.answer = daily_number(self.day)
        else:
            self.answer = (rng or random.SystemRandom()).randint(self.low, self.high)
        self.guesses = []           # (number, result)
        self.lo, self.hi = self.low, self.high   # where the sheep can still be, from the hints

    @property
    def won(self):
        return any(r == "win" for _, r in self.guesses)

    @property
    def over(self):
        return self.won or len(self.guesses) >= self.max_guesses

    @property
    def left(self):
        return self.max_guesses - len(self.guesses)

    def guess(self, n):
        if self.over:
            raise ValueError("The round is over")
        if not self.low <= n <= self.high:
            return "outside"
        if any(g == n for g, _ in self.guesses):
            return "repeat"
        if n == self.answer:
            result = "win"
        elif n < self.answer:
            result = "low"          # the sheep is higher
            self.lo = max(self.lo, n + 1)
        else:
            result = "high"         # the sheep is lower
            self.hi = min(self.hi, n - 1)
        self.guesses.append((n, result))
        return result


ARROWS = {"low": "⬆️", "high": "⬇️", "win": "🐑"}


def share_text(game):
    """Spoiler-free result: which way each guess pointed, never the numbers."""
    rules = MODES[game.mode]
    title = f"Daily Baa #{puzzle_number(game.day)}" if game.mode == "daily" else rules["name"]
    score = f"{len(game.guesses)}/{game.max_guesses}" if game.won else f"X/{game.max_guesses}"
    return f"{title} {score}\n" + "".join(ARROWS[r] for _, r in game.guesses) + ("" if game.won else "❌") + "\nguess.etworks.xyz"
