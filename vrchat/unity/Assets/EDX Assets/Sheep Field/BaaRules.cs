// Daily Baa for VRChat, by Maddie/Matta (E_DX). MIT licence: see LICENSE.md in the package.
//
// Daily Baa's rules for UdonSharp, the same as the website (guess.etworks.xyz) and the Python game:
// a sheep hides in a field numbered 1 to 100 and you have 6 guesses. Today's sheep is
// EDXDaily.Number("daily-baa", date, 1, 100): the first 4 bytes of SHA-256("daily-baa:yyyy-mm-dd") mod 100, plus 1,
// so a VRChat room hunts the same sheep as everyone on the website. Puzzle #1 was 14 December 2026.
using RBI.Core;

namespace RBI.DailyBaa
{
    public static class BaaRules
    {
        public const int Low = 1;
        public const int High = 100;
        public const int MaxGuesses = 6;
        public const int LaunchKey = 20261214;

        // Results of a guess. Outside and Repeat don't use a guess.
        public const int Outside = 0;
        public const int Repeat = 1;
        public const int SheepIsHigher = 2;   // the guess was too low
        public const int SheepIsLower = 3;    // the guess was too high
        public const int Found = 4;

        public static int DailyNumber(int year, int month, int day)
        {
            return EDXDaily.Number("daily-baa", year, month, day, Low, High);
        }

        public static int DailyNumberForKey(int key)
        {
            return DailyNumber(key / 10000, (key / 100) % 100, key % 100);
        }

        /// Daily Baa #n for a date key (1 on 14 December 2026; 0 or less before it).
        public static int PuzzleNumber(int key)
        {
            return DayNumber(key) - DayNumber(LaunchKey) + 1;
        }

        /// What a guess does, given the answer and the guesses made so far (count of them used from the array).
        public static int Judge(int answer, int guess, byte[] guesses, int count)
        {
            if (guess < Low || guess > High) return Outside;
            for (int i = 0; i < count && guesses != null && i < guesses.Length; i++) if (guesses[i] == guess) return Repeat;
            if (guess == answer) return Found;
            return guess < answer ? SheepIsHigher : SheepIsLower;
        }

        public static bool Won(int answer, byte[] guesses, int count)
        {
            for (int i = 0; i < count && guesses != null && i < guesses.Length; i++) if (guesses[i] == answer) return true;
            return false;
        }

        public static bool Over(int answer, byte[] guesses, int count)
        {
            return count >= MaxGuesses || Won(answer, guesses, count);
        }

        /// The lowest number the sheep can still be on, from the hints so far.
        public static int LowestLeft(int answer, byte[] guesses, int count)
        {
            int lo = Low;
            for (int i = 0; i < count && guesses != null && i < guesses.Length; i++)
                if (guesses[i] < answer && guesses[i] + 1 > lo) lo = guesses[i] + 1;
            return lo;
        }

        /// The highest number the sheep can still be on, from the hints so far.
        public static int HighestLeft(int answer, byte[] guesses, int count)
        {
            int hi = High;
            for (int i = 0; i < count && guesses != null && i < guesses.Length; i++)
                if (guesses[i] > answer && guesses[i] - 1 < hi) hi = guesses[i] - 1;
            return hi;
        }

        /// The spoiler-free arrows the website shares, as text: ^ the sheep was higher, v lower, B found, X not found.
        public static string Trail(int answer, byte[] guesses, int count)
        {
            string s = "";
            for (int i = 0; i < count && guesses != null && i < guesses.Length; i++)
                s += guesses[i] == answer ? "B" : (guesses[i] < answer ? "^" : "v");
            if (count >= MaxGuesses && !Won(answer, guesses, count)) s += "X";
            return s;
        }

        private static int DayNumber(int key)
        {
            int y = key / 10000, m = (key / 100) % 100, d = key % 100;
            int[] before = { 0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334 };
            bool leap = (y % 4 == 0 && y % 100 != 0) || y % 400 == 0;
            int p = y - 1;
            return p * 365 + p / 4 - p / 100 + p / 400 + before[m - 1] + (leap && m > 2 ? 1 : 0) + d - 1;
        }
    }
}
