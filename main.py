"""Daily Baa. python3 main.py plays today's puzzle; --practice for a random one; --classic for the original
1 to 6 game with three tries. The code is in the daily_baa package."""
import sys

from daily_baa.cli import main

if __name__ == "__main__":
    sys.exit(main())
