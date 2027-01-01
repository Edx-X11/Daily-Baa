<p align="center"><img src="docs/baa-icon.png" alt="Daily Baa icon" width="96"></p>

<h1 align="center">Daily Baa</h1>

<p align="center">A sheep hides somewhere in a field from 1 to 100: the same sheep for everyone, a new one every day. Six guesses, and after each you're told higher or lower.<br>
Play it in a browser or a terminal; both pick the same sheep. Themed with <a href="https://github.com/Edx-X11/E_DX-Rose">E_DX Rose</a>.</p>

<p align="center">
<a href="https://github.com/Edx-X11/Daily-Baa/actions/workflows/ci.yml"><img alt="Build" src="https://img.shields.io/github/actions/workflow/status/Edx-X11/Daily-Baa/ci.yml?branch=main&style=for-the-badge&labelColor=160c12&color=8fd6a5&label=build"></a>
<a href="https://guess.etworks.xyz/"><img alt="Play" src="https://img.shields.io/badge/play-guess.etworks.xyz-e7a3ad?style=for-the-badge&labelColor=160c12"></a>
<a href="https://github.com/Edx-X11/Daily-Baa/wiki"><img alt="Wiki" src="https://img.shields.io/badge/wiki-read%20me-f3c1c9?style=for-the-badge&labelColor=160c12"></a>
</p>

![Daily Baa: the field after three guesses](docs/screenshot.png)

## Download

**Install it from the website**: open [guess.etworks.xyz](https://guess.etworks.xyz/) and use your browser's Install option (on iPhone and iPad: Share, then Add to Home Screen). It gets its own icon and window and plays offline.

**[Or get the latest release](https://github.com/Edx-X11/Daily-Baa/releases/latest)**: apps for Windows, macOS, Linux (AppImage, .deb, .rpm, Flatpak, Snap; x86-64 and ARM), FreeBSD and Android, plus terminal editions that run as far back as Windows 7 and a one-file `.pyz` for anything with Python 3.8. See the wiki's [Apps](https://github.com/Edx-X11/Daily-Baa/wiki/Apps) page for which to pick.

## How to play

- One sheep, a field of **1 to 100**, **six guesses**.
- After each guess: **higher** or **lower**, and the field shrinks to where the sheep can still be.
- Six guesses isn't quite enough to always win: halving the field every time finds the sheep about two days in three.
- Share your result without spoilers: it shows which way each guess pointed, never the numbers.

```text
Daily Baa #1 3/6
⬆️⬆️🐑
guess.etworks.xyz
```

**Practice** gives a random sheep as often as you like. **Classic** is the original game: 1 to 6, three tries.

## In a terminal

```sh
python3 main.py              # today's Daily Baa: the same sheep as the website
python3 main.py --practice   # a random sheep
python3 main.py --classic    # 1 to 6, three tries
```

Or install it as a command: `pip install git+https://github.com/Edx-X11/Daily-Baa`, then `daily-baa`. Python 3.8 or newer, nothing else.

## How everyone gets the same sheep

The sheep for a date is the first 4 bytes of SHA-256 of `daily-baa:` + the date (like `daily-baa:2026-12-14`), as a number, mod 100, plus 1. The days follow your own clock, so a new sheep arrives at your midnight. Puzzle #1 was 14 December 2026.

The website (`site/static/baa.js`) and the Python game (`daily_baa/`) are checked against the same 400 days in `spec/daily-numbers.tsv`, so they never disagree.

## In VRChat

**Daily Baa for VRChat** (VCC listing `https://guess.etworks.xyz/vpm.json`, built from [`vrchat/`](vrchat)): a Sheep Field where the whole instance hunts today's sheep together, the same sheep as the website, synced for late joiners, with each player's tally kept by VRChat persistence. Every push checks the rules against `spec/daily-numbers.tsv` and 400 games of the Python version. See [the wiki](https://github.com/Edx-X11/Daily-Baa/wiki/VRChat).

## Releases

Releases happen on their own when a new version reaches `main`. Bumping the version in `pyproject.toml` (with its `CHANGELOG.md` entry) publishes the wheel and source package. Bumping a VRChat package's version publishes its VCC zip and .unitypackage. Both appear on the [Releases page](https://github.com/Edx-X11/Daily-Baa/releases).

## Licence

MIT. Made with love by [Maddie/Matta (E_DX)](https://maddie.etworks.xyz/) for RB Industries.
