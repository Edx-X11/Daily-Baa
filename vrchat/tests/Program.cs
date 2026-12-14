// Tests for Daily Baa for VRChat's rules, run as plain .NET in CI: today's sheep against spec/daily-numbers.tsv
// (the website's and Python's), and whole games against the Python game (daily_baa.game).
using System;
using System.Globalization;
using System.IO;
using RBI.DailyBaa;

internal static class Program
{
    private static int _checks, _failures;
    private static string _root;

    private static int Main(string[] args)
    {
        _root = Path.GetFullPath(args.Length > 0 ? args[0] : ".");
        Run("Today's sheep matches spec/daily-numbers.tsv (website and Python)", Daily);
        Run("Puzzle numbers match Python", Puzzles);
        Run("Whole games play out like the Python game", Games);
        Run("Trails and edges", Edges);
        Console.WriteLine();
        Console.WriteLine(_failures == 0 ? $"All {_checks} checks passed." : $"{_failures} of {_checks} checks FAILED.");
        return _failures == 0 ? 0 : 1;
    }

    private static void Run(string name, Action test)
    {
        int before = _checks, failedBefore = _failures;
        try { test(); }
        catch (Exception e) { Fail("crashed: " + e); }
        Console.WriteLine($"{(_failures == failedBefore ? "ok  " : "FAIL")} {name} ({_checks - before} checks)");
    }

    private static void Check(bool ok, string what) { _checks++; if (!ok) Fail(what); }
    private static void Equal<T>(T want, T got, string what) => Check(Equals(want, got), $"{what}: wanted {want}, got {got}");
    private static void Fail(string what) { _failures++; if (_failures <= 40) Console.WriteLine("  " + what); }
    private static int I(string s) => int.Parse(s, CultureInfo.InvariantCulture);
    private static int Key(string iso) => I(iso.Substring(0, 4)) * 10000 + I(iso.Substring(5, 2)) * 100 + I(iso.Substring(8, 2));

    private static void Daily()
    {
        int n = 0;
        foreach (string line in File.ReadAllLines(Path.Combine(_root, "spec/daily-numbers.tsv")))
        {
            if (line.StartsWith("#") || line.Trim().Length == 0) continue;
            var p = line.Split('\t');
            Equal(I(p[1].Trim()), BaaRules.DailyNumberForKey(Key(p[0])), "sheep on " + p[0]);
            n++;
        }
        Check(n >= 400, "400 days checked");
    }

    private static void Puzzles()
    {
        foreach (string line in File.ReadAllLines(Path.Combine(_root, "vrchat/tests/vectors/puzzles.tsv")))
        {
            if (line.StartsWith("#")) continue;
            var p = line.Split('\t');
            Equal(I(p[1]), BaaRules.PuzzleNumber(Key(p[0])), "puzzle number for " + p[0]);
        }
        Equal(1, BaaRules.PuzzleNumber(20261214), "puzzle #1 is 14 December 2026");
    }

    private static void Games()
    {
        int games = 0;
        foreach (string line in File.ReadAllLines(Path.Combine(_root, "vrchat/tests/vectors/games.tsv")))
        {
            if (line.StartsWith("#")) continue;
            var p = line.Split('\t');
            int answer = I(p[0]);
            byte[] guesses = new byte[0];
            for (int s = 1; s < p.Length; s++)
            {
                var step = p[s].Split(':');
                int n = I(step[0]);
                Check(!BaaRules.Over(answer, guesses, guesses.Length), $"game {games}: not over before step {s}");
                int result = BaaRules.Judge(answer, n, guesses, guesses.Length);
                Equal(I(step[1]), result, $"game {games} (sheep {answer}) guess {n}");
                if (result >= BaaRules.SheepIsHigher)
                {
                    var next = new byte[guesses.Length + 1];
                    guesses.CopyTo(next, 0);
                    next[guesses.Length] = (byte)n;
                    guesses = next;
                }
                Equal(I(step[2]), BaaRules.LowestLeft(answer, guesses, guesses.Length), $"game {games} lowest after {n}");
                Equal(I(step[3]), BaaRules.HighestLeft(answer, guesses, guesses.Length), $"game {games} highest after {n}");
            }
            Check(BaaRules.Over(answer, guesses, guesses.Length), $"game {games} is over at the end");
            games++;
        }
        Check(games == 400, "400 games");
    }

    private static void Edges()
    {
        byte[] g = { 50, 25, 30 };
        Equal("v^B", BaaRules.Trail(30, g, 3), "a won trail");
        byte[] lost = { 1, 2, 3, 4, 5, 6 };
        Equal("^^^^^^X", BaaRules.Trail(99, lost, 6), "a lost trail ends in X");
        Check(BaaRules.Over(99, lost, 6) && !BaaRules.Won(99, lost, 6), "six misses is over, not won");
        Equal(BaaRules.Outside, BaaRules.Judge(5, 0, null, 0), "0 is outside the field");
        Equal(BaaRules.Outside, BaaRules.Judge(5, 101, null, 0), "101 is outside the field");
        Equal(BaaRules.Found, BaaRules.Judge(5, 5, null, 0), "found with no guesses before");
        Equal(1, BaaRules.LowestLeft(5, null, 0), "lowest with no guesses");
        Equal(100, BaaRules.HighestLeft(5, null, 0), "highest with no guesses");
    }
}
