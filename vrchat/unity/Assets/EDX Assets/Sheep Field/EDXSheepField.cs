// Daily Baa for VRChat, by Maddie/Matta (E_DX). MIT licence: see LICENSE.md in the package.
//
// A 10 x 10 field where everyone in the instance hunts the same sheep together: today's Daily Baa (the same
// sheep as guess.etworks.xyz) or a practice round. Anyone can guess; the round is synced, late joiners included.
// Each player's own tally (daily rounds seen and won with their rooms) is kept with VRChat persistence.
// Make one with EDX Assets > Sheep Field > Create Sheep Field.
//
// For your own scripts:
//   field.answerShown         true once the round is over (the sheep is on show)
//   field.roundKey            the daily round's date as yyyymmdd (0 in practice)
//   Listeners get _OnGuess, _OnSheepFound and _OnRoundOver (on every player, after the field is drawn).
using UdonSharp;
using UnityEngine;
using UnityEngine.UI;
using VRC.SDK3.Persistence;
using VRC.SDKBase;
using VRC.Udon;
using RBI.Core;

namespace RBI.DailyBaa
{
    [UdonBehaviourSyncMode(BehaviourSyncMode.Manual)]
    public partial class EDXSheepField : UdonSharpBehaviour
    {
        [Header("Field")]
        public Image[] cells;           // 100, numbered 1 to 100 from the top left
        public Text[] cellTexts;
        public Text titleText;
        public Text statusText;
        public Text trailText;
        public Text statsText;

        [Header("Events")]
        public UdonBehaviour[] listeners;
        public string guessEvent = "_OnGuess";
        public string sheepFoundEvent = "_OnSheepFound";
        public string roundOverEvent = "_OnRoundOver";

        [Header("Persistence")]
        [Tooltip("Keep each player's tally of daily rounds with VRChat persistence (PlayerData).")]
        public bool keepTally = true;

        // Synced round state: hidden in the Inspector because it's set in play. Public so other scripts can read it.
        [UdonSynced] [HideInInspector] public int roundKey;        // daily: yyyymmdd; practice: 0
        [UdonSynced] [HideInInspector] public int practiceAnswer;
        [UdonSynced] [HideInInspector] public byte[] guesses = new byte[0];
        [UdonSynced] [HideInInspector] public string lastBy = "";
        [UdonSynced] [HideInInspector] public int revision;

        [System.NonSerialized] public bool answerShown;

        private int _seenRevision = -1;
        private bool _baselined;
        private bool _restored;
        private int _played, _won;

        private Color _cellColor = new Color(0.2f, 0.102f, 0.149f);
        private Color _outColor = new Color(0.141f, 0.075f, 0.106f);
        private Color _higherColor = new Color(0.471f, 0.761f, 0.753f);
        private Color _lowerColor = new Color(0.725f, 0.627f, 0.941f);
        private Color _foundColor = new Color(0.561f, 0.839f, 0.647f);
        private Color _sheepColor = new Color(0.906f, 0.639f, 0.678f);

        private void Start()
        {
            if (Networking.IsOwner(gameObject) && roundKey == 0 && practiceAnswer == 0)
            {
                // The first player in starts today's round, so the field is never empty
                roundKey = EDXDaily.TodayKeyLocal();
                guesses = new byte[0];
                revision = 1;
                RequestSerialization();
            }
            // The owner's state is its own: nothing to replay. Everyone else baselines on the first state received.
            if (Networking.IsOwner(gameObject)) { _baselined = true; _seenRevision = revision; }
            Draw();
        }

        // ---------------------------------------------------------------- buttons

        /// Starts today's Daily Baa (by the date of whoever presses it) unless that round is already on.
        public void _Today()
        {
            int today = EDXDaily.TodayKeyLocal();
            if (roundKey == today) return;
            TakeOwnership();
            roundKey = today;
            practiceAnswer = 0;
            guesses = new byte[0];
            lastBy = "";
            Commit();
        }

        /// Starts a practice round with a random sheep.
        public void _Practice()
        {
            TakeOwnership();
            roundKey = 0;
            practiceAnswer = Random.Range(BaaRules.Low, BaaRules.High + 1);
            guesses = new byte[0];
            lastBy = "";
            Commit();
        }

        /// Guesses a cell (1 to 100). The cell buttons call this through _G1 ... _G100.
        public void _Guess(int n)
        {
            int answer = Answer();
            if (answer < 1 || BaaRules.Over(answer, guesses, guesses.Length)) return;
            int result = BaaRules.Judge(answer, n, guesses, guesses.Length);
            if (result == BaaRules.Outside || result == BaaRules.Repeat) return;
            TakeOwnership();
            byte[] next = new byte[guesses.Length + 1];
            for (int i = 0; i < guesses.Length; i++) next[i] = guesses[i];
            next[guesses.Length] = (byte)n;
            guesses = next;
            VRCPlayerApi me = Networking.LocalPlayer;
            lastBy = me != null ? me.displayName : "";
            Commit();
        }

        public int _Answer()
        {
            return Answer();
        }

        // ---------------------------------------------------------------- sync

        private void TakeOwnership()
        {
            if (!Networking.IsOwner(gameObject)) Networking.SetOwner(Networking.LocalPlayer, gameObject);
        }

        private void Commit()
        {
            revision++;
            RequestSerialization();
            _baselined = true;
            Draw();
            Announce();
        }

        public override void OnDeserialization()
        {
            Draw();
            if (!_baselined)
            {
                // A late joiner's first state: they didn't see this round's guesses happen, so nothing is announced or counted
                _baselined = true;
                _seenRevision = revision;
                return;
            }
            Announce();
        }

        /// Tells listeners about a change this player has just seen, once per revision, and keeps the tally.
        private void Announce()
        {
            if (revision == _seenRevision) return;
            _seenRevision = revision;
            int answer = Answer();
            int count = guesses == null ? 0 : guesses.Length;
            if (answer < 1 || count == 0) return;   // a new round, not a guess
            bool won = BaaRules.Won(answer, guesses, count);
            EDXEvents.Send(listeners, guessEvent);
            if (won && guesses[count - 1] == answer) EDXEvents.Send(listeners, sheepFoundEvent);
            if (BaaRules.Over(answer, guesses, count)) { EDXEvents.Send(listeners, roundOverEvent); Tally(won); }
        }

        public override void OnPlayerRestored(VRCPlayerApi player)
        {
            if (player == null || !player.isLocal) return;
            _restored = true;
            int v;
            _played = PlayerData.TryGetInt(player, "edx-dailybaa.played", out v) ? v : 0;
            _won = PlayerData.TryGetInt(player, "edx-dailybaa.won", out v) ? v : 0;
            DrawStats();
        }

        // ---------------------------------------------------------------- drawing

        private int Answer()
        {
            return roundKey > 0 ? BaaRules.DailyNumberForKey(roundKey) : practiceAnswer;
        }

        private void Draw()
        {
            if (guesses == null) guesses = new byte[0];
            int answer = Answer();
            int count = guesses.Length;
            bool won = answer > 0 && BaaRules.Won(answer, guesses, count);
            bool over = answer > 0 && BaaRules.Over(answer, guesses, count);
            int lo = answer > 0 ? BaaRules.LowestLeft(answer, guesses, count) : BaaRules.Low;
            int hi = answer > 0 ? BaaRules.HighestLeft(answer, guesses, count) : BaaRules.High;

            for (int n = 1; n <= 100; n++)
            {
                int i = n - 1;
                if (cells == null || i >= cells.Length || cells[i] == null) continue;
                int at = IndexOf(n);
                Color c = (n < lo || n > hi) ? _outColor : _cellColor;
                string label = n.ToString();
                if (at >= 0)
                {
                    if (n == answer) { c = _foundColor; label = "BAA"; }
                    else if (n < answer) { c = _higherColor; label = n + "^"; }
                    else { c = _lowerColor; label = n + "v"; }
                }
                else if (over && n == answer)
                {
                    c = _sheepColor;
                    label = "BAA";
                }
                cells[i].color = c;
                if (cellTexts != null && i < cellTexts.Length && cellTexts[i] != null) cellTexts[i].text = label;
            }

            if (titleText != null)
                titleText.text = roundKey > 0 ? "Daily Baa #" + BaaRules.PuzzleNumber(roundKey) + ", " + EDXDaily.IsoDate(roundKey / 10000, (roundKey / 100) % 100, roundKey % 100) : "Practice";
            if (statusText != null)
            {
                int left = BaaRules.MaxGuesses - count;
                string who = lastBy.Length > 0 ? " (" + lastBy + ")" : "";
                if (answer < 1) statusText.text = "Press Today or Practice to start.";
                else if (won) statusText.text = "Found in " + count + "!" + who + " The sheep was on " + answer + ".";
                else if (over) statusText.text = "Out of guesses. The sheep was on " + answer + ".";
                else if (count == 0) statusText.text = "Where's the sheep? 6 guesses, 1 to 100. Anyone can guess.";
                else
                {
                    int last = guesses[count - 1];
                    statusText.text = (last < answer ? "Higher than " : "Lower than ") + last + who + ". " + left + (left == 1 ? " guess" : " guesses") + " left, " + lo + " to " + hi + ".";
                }
            }
            if (trailText != null) trailText.text = answer > 0 ? BaaRules.Trail(answer, guesses, count) : "";
            answerShown = over;

            DrawStats();
        }

        private void Tally(bool won)
        {
            if (!keepTally || !_restored || roundKey == 0) return;
            int seen;
            if (PlayerData.TryGetInt(Networking.LocalPlayer, "edx-dailybaa.last", out seen) && seen == roundKey) return;
            _played++;
            if (won) _won++;
            PlayerData.SetInt("edx-dailybaa.last", roundKey);
            PlayerData.SetInt("edx-dailybaa.played", _played);
            PlayerData.SetInt("edx-dailybaa.won", _won);
        }

        private void DrawStats()
        {
            if (statsText == null) return;
            statsText.text = !keepTally ? "" : (_restored ? "You: " + _won + " of " + _played + " daily sheep found with your rooms." : "");
        }

        private int IndexOf(int n)
        {
            for (int i = 0; i < guesses.Length; i++) if (guesses[i] == n) return i;
            return -1;
        }
    }
}
