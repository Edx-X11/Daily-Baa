# Terminal

Python 3.8 or newer.

```sh
python3 main.py                       # today's Daily Baa
python3 main.py --practice            # a random sheep
python3 main.py --classic             # 1 to 6, three tries
python3 main.py --date 2026-12-25     # the Daily Baa for another day
python3 main.py --plain               # no colours
```

`pip install git+https://github.com/Edx-X11/Daily-Baa` installs it as `daily-baa`.

**One file, any system.** Each release has `Daily-Baa-<version>-terminal-any.pyz`: the whole game in one file. Run it with `python3 Daily-Baa-<version>-terminal-any.pyz` on anything that has Python 3.8 or newer: FreeBSD and the other BSDs, older Macs, Linux on any processor, Windows.

The field is drawn as a grid: numbers where the sheep can still be, gaps where it can't. At the end you get the same share text as the website.
