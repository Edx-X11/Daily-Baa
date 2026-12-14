"""Daily Baa: one sheep hidden in a field of 1 to 100, the same for everyone each day. Six guesses."""
from .game import Game, MODES, daily_number, puzzle_number, share_text

__all__ = ["Game", "MODES", "daily_number", "puzzle_number", "share_text"]
__version__ = "2.0.0"
