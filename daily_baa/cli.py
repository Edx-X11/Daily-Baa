"""Play Daily Baa in a terminal: python3 main.py [--practice | --classic] [--date YYYY-MM-DD]"""
import argparse
import sys
from datetime import date

from . import __version__
from .game import MODES, Game, puzzle_number, share_text

ROSE, DIM, GREEN, GOLD, RESET = "\033[38;2;231;163;173m", "\033[38;2;158;140;153m", "\033[38;2;143;214;165m", "\033[38;2;240;163;89m", "\033[0m"


def field(game, colour):
    """The field as a 10-wide grid: dots where the sheep could be, gaps where it can't, guesses marked."""
    rows, tried = [], {g: r for g, r in game.guesses}
    per_row = 10 if game.high > 10 else game.high
    for start in range(game.low, game.high + 1, per_row):
        cells = []
        for n in range(start, min(start + per_row, game.high + 1)):
            if tried.get(n) == "win":
                c = f"{GREEN}🐑{RESET}" if colour else "🐑"
            elif n in tried:
                c = f"{DIM}{n:>2}{RESET}" if colour else "xx"
            elif game.lo <= n <= game.hi:
                c = f"{ROSE}{n:>2}{RESET}" if colour else f"{n:>2}"
            else:
                c = "  "
            cells.append(c)
        rows.append(" ".join(cells))
    return "\n".join(rows)


def _console():
    """Make the terminal safe to print to, and say whether it shows colours. Old consoles (Windows 7 and 8, or output
    sent to a file on Windows) can't show the sheep emoji, so those print as '?' rather than crashing; Windows consoles
    that can't understand colour codes get none."""
    for stream in (sys.stdout, sys.stderr):
        try:
            "🐑⬆❌".encode(stream.encoding or "ascii")
        except (UnicodeEncodeError, LookupError):
            try:
                stream.reconfigure(errors="replace")
            except (AttributeError, ValueError):
                pass
    if sys.platform != "win32":
        return True
    try:
        import ctypes
        k = ctypes.windll.kernel32
        h = k.GetStdHandle(-11)
        mode = ctypes.c_uint32()
        return bool(k.GetConsoleMode(h, ctypes.byref(mode)) and k.SetConsoleMode(h, mode.value | 0x0004))
    except (AttributeError, OSError):
        return False


def main(argv=None):
    p = argparse.ArgumentParser(prog="daily-baa", description="Find the sheep hiding in the field.")
    g = p.add_mutually_exclusive_group()
    g.add_argument("--practice", action="store_true", help="a random sheep, as many times as you like")
    g.add_argument("--classic", action="store_true", help="the original: 1 to 6, three tries")
    p.add_argument("--date", help="play the Daily Baa for another day (YYYY-MM-DD)")
    p.add_argument("--plain", action="store_true", help="no colours")
    p.add_argument("--version", action="version", version=f"Daily Baa {__version__}")
    a = p.parse_args(argv)
    mode = "practice" if a.practice else "classic" if a.classic else "daily"
    day = date.fromisoformat(a.date) if a.date else date.today()
    vt = _console()
    colour = not a.plain and sys.stdout.isatty() and vt
    game = Game(mode, day=day)

    title = f"Daily Baa #{puzzle_number(day)}" if mode == "daily" else MODES[mode]["name"]
    print(f"{title}: a sheep is hiding somewhere from {game.low} to {game.high}. You have {game.max_guesses} guesses.")
    while not game.over:
        if game.high > 10:
            print(field(game, colour))
        try:
            text = input(f"Guess ({game.left} left): ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\nBye!")
            return 0
        if not text.isdigit():
            print(f"Type a whole number from {game.low} to {game.high}.")
            continue
        n = int(text)
        result = game.guess(n)
        if result == "outside":
            print(f"The field only goes from {game.low} to {game.high}.")
        elif result == "repeat":
            print(f"You've tried {n} already.")
        elif result == "low":
            print(f"Higher! The sheep is above {n}." + ("" if game.over else ""))
        elif result == "high":
            print(f"Lower! The sheep is below {n}.")
    if game.won:
        print(f"{GREEN if colour else ''}Baa! Found it in {len(game.guesses)}: it was {game.answer}.{RESET if colour else ''}")
    else:
        print(f"Out of guesses. The sheep was at {game.answer}.")
    print()
    print(share_text(game))
    if mode == "daily":
        print("\nA new sheep tomorrow. Play on the web at guess.etworks.xyz")
    return 0


if __name__ == "__main__":
    sys.exit(main())
