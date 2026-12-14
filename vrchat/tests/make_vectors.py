"""Writes reference games for the VRChat package's C# from the Python game (daily_baa.game). CI fails if they change."""
import os
import random
import sys
from datetime import date, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(os.path.dirname(HERE)))
from daily_baa.game import Game, puzzle_number  # noqa: E402

CODES = {"outside": 0, "repeat": 1, "low": 2, "high": 3, "win": 4}
rng = random.Random(1836)
with open(os.path.join(HERE, "vectors", "games.tsv"), "w", encoding="utf-8", newline="\n") as f:
    f.write("# answer, then per guess: number:result code:lowest left:highest left (codes 0 outside, 1 repeat, 2 higher, 3 lower, 4 found).\n")
    for _ in range(400):
        answer = rng.randint(1, 100)
        g = Game("practice", answer=answer)
        steps = []
        while not g.over:
            n = rng.choice([rng.randint(1, 100), rng.randint(g.lo, g.hi), rng.randint(-3, 105)] + [x for x, _ in g.guesses])
            r = g.guess(n)
            steps.append("%d:%d:%d:%d" % (n, CODES[r], g.lo, g.hi))
        f.write("%d\t%s\n" % (answer, "\t".join(steps)))
with open(os.path.join(HERE, "vectors", "puzzles.tsv"), "w", encoding="utf-8", newline="\n") as f:
    f.write("# date and Daily Baa puzzle number.\n")
    d = date(2026, 12, 1)
    for i in range(0, 4000, 13):
        day = d + timedelta(days=i)
        f.write("%s\t%d\n" % (day.isoformat(), puzzle_number(day)))
print("vectors written")
