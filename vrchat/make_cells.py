"""Writes EDXSheepField.Cells.cs: one parameterless method per cell (_G1 ... _G100), because a Unity button can only
call an Udon event by name, with no arguments. CI checks the file is up to date."""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "unity", "Assets", "EDX Assets", "Sheep Field", "EDXSheepField.Cells.cs")
lines = ["// Daily Baa for VRChat, by Maddie/Matta (E_DX). MIT licence: see LICENSE.md in the package.",
         "// Made by vrchat/make_cells.py: one event per cell for the buttons to call. Edit that script, not this file.",
         "",
         "namespace RBI.DailyBaa",
         "{",
         "    public partial class EDXSheepField",
         "    {"]
for n in range(1, 101):
    lines.append("        public void _G%d() { _Guess(%d); }" % (n, n))
lines += ["    }", "}"]
open(OUT, "w", encoding="utf-8", newline="\n").write("\n".join(lines) + "\n")
print("wrote", os.path.relpath(OUT, os.path.dirname(HERE)))
