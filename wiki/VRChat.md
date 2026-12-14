# Daily Baa in VRChat

A **Sheep Field** for VRChat worlds: everyone in the instance hunts the same sheep together. Built on [E_DX Udon Core](https://github.com/Edx-X11/seedgen/wiki/Udon-Core).

In the VRChat Creator Companion: **Settings → Packages → Add Repository** with `https://guess.etworks.xyz/vpm.json`, then add **Daily Baa for VRChat** (VCC adds Udon Core with it). Or download [Daily-Baa-Sheep-Field.unitypackage](https://guess.etworks.xyz/vrchat/Daily-Baa-Sheep-Field.unitypackage) and import E_DX Udon Core too. Needs VRChat Worlds SDK 3.10.4 or newer. Then use **EDX Assets → Sheep Field → Create Sheep Field**.

## Playing

- **Today's sheep** starts today's Daily Baa: the same sheep as [guess.etworks.xyz](https://guess.etworks.xyz/), by the date of whoever presses it. The first player in starts it for you.
- **Practice** hides a sheep at random.
- Anyone can tap a square. Everyone sees the guesses, which squares are ruled out, and who guessed last. There are 6 guesses, numbered 1 to 100 from the top left.
- Late joiners see the round as it stands.

Each player's tally of daily sheep found with their rooms is kept between visits by VRChat's persistence (PlayerData). A round counts once per day, and only for players who were there when it ended. Untick **Keep Tally** to turn this off.

## For your own scripts

Everything is in the `RBI.DailyBaa` namespace (`using RBI.DailyBaa;`). Listeners get `_OnGuess`, `_OnSheepFound` and `_OnRoundOver` on every player. `field.answerShown` and `field.roundKey` (the round's date as yyyymmdd, or 0 for practice) are there to read, and `BaaRules` has the rules themselves:

```csharp
int sheep = BaaRules.DailyNumber(2026, 12, 14);   // the same as the website
int puzzle = BaaRules.PuzzleNumber(20261214);     // 1
```

## Tested

On every push, the rules are compiled with .NET and checked against `spec/daily-numbers.tsv` (400 days, the same file the website and Python pass), and 400 whole games are played against the Python game.
