// Daily Baa for VRChat: editor builder, by Maddie/Matta (E_DX). MIT licence: see LICENSE.md in the package.
//   EDX Assets > Sheep Field > Create Sheep Field   (also GameObject > EDX Assets > Sheep Field)
// Built with E_DX Udon Core's UI kit: a 10 x 10 field of buttons, each wired to its own _G1 ... _G100 event.
// Saved as "Daily Baa Sheep Field.prefab" next to the script.
#if UNITY_EDITOR
using System;
using UdonSharpEditor;
using UnityEditor;
using UnityEngine;
using UnityEngine.UI;
using VRC.Udon;
using RBI.Core;

namespace RBI.DailyBaa
{
    public static class EDXSheepFieldBuilder
    {
        private const string LayoutVersion = "1";
        private const float W = 1180f, H = 1400f;
        private const float Cell = 100f, Gap = 6f;

        private static string PrefabPath()
        {
            return EDXUIKit.FolderOf(typeof(EDXSheepField), "Assets/EDX Assets/Sheep Field") + "/Daily Baa Sheep Field.prefab";
        }

        [MenuItem("EDX Assets/Sheep Field/Create Sheep Field", false, 0)]
        [MenuItem("GameObject/EDX Assets/Sheep Field", false, 12)]
        public static void Create()
        {
            EDXUIKit.CreateTool("the Sheep Field", new Type[] { typeof(EDXSheepField) }, PrefabPath(), LayoutVersion, Build, true);
        }

        [MenuItem("EDX Assets/Sheep Field/Rebuild Prefab", false, 1)]
        public static void Rebuild()
        {
            EDXUIKit.WhenReady("the Sheep Field", new Type[] { typeof(EDXSheepField) }, () => EDXUIKit.BuildPrefab(PrefabPath(), Build));
        }

        [MenuItem("EDX Assets/Sheep Field/Open guess.etworks.xyz", false, 20)]
        public static void Site()
        {
            Application.OpenURL("https://guess.etworks.xyz/");
        }

        private static GameObject Build(UnityEngine.SceneManagement.Scene scene)
        {
            GameObject root = EDXUIKit.Canvas(scene, "Daily Baa Sheep Field", W, H, 0.0013f);
            EDXUIKit.MarkLayout(root, LayoutVersion);
            EDXUIKit.Img(root, "Background", 0, 0, W, H, EDXUIKit.Night, true, EDXUIKit.PanelMaterial("Board", 0.05f, 0.004f, 0.5f));

            var field = root.AddUdonSharpComponent<EDXSheepField>();
            UdonBehaviour ub = UdonSharpEditorUtility.GetBackingUdonBehaviour(field);
            if (ub == null || ub.programSource == null)
            {
                Debug.LogError("[EDX Assets] The Sheep Field's Udon program wasn't assigned. Let UdonSharp finish compiling, then try again.");
                UnityEngine.Object.DestroyImmediate(root);
                return null;
            }

            EDXUIKit.Txt(root, "Brand", 48, 30, 400, 50, "DAILY BAA", 36, EDXUIKit.Rose, TextAnchor.MiddleLeft, FontStyle.Bold);
            field.titleText = EDXUIKit.Txt(root, "Round", 420, 30, 712, 50, "", 30, EDXUIKit.Ink, TextAnchor.MiddleRight);
            field.statusText = EDXUIKit.Txt(root, "Status", 48, 92, 1084, 90, "", 30, EDXUIKit.Ink, TextAnchor.MiddleLeft);

            // The field: grass-dark cells, 1 to 100 from the top left
            float x0 = (W - (10 * Cell + 9 * Gap)) / 2f, y0 = 196f;
            field.cells = new Image[100];
            field.cellTexts = new Text[100];
            Material cellMat = EDXUIKit.PanelMaterial("Cell", 0.16f);
            for (int n = 1; n <= 100; n++)
            {
                int i = n - 1, col = i % 10, row = i / 10;
                Text label; Image img;
                EDXUIKit.Btn(root, "Cell " + n, x0 + col * (Cell + Gap), y0 + row * (Cell + Gap), Cell, Cell, n.ToString(), 30, ub, "_G" + n, out label, out img, cellMat);
                field.cells[i] = img;
                field.cellTexts[i] = label;
            }

            float by = y0 + 10 * (Cell + Gap) + 20;
            Text t; Image b;
            EDXUIKit.Btn(root, "Today", 48, by, 240, 80, "Today's sheep", 28, ub, "_Today", out t, out b);
            b.color = EDXUIKit.Rose;
            t.color = EDXUIKit.Night;
            EDXUIKit.Btn(root, "Practice", 300, by, 200, 80, "Practice", 28, ub, "_Practice", out t, out b);
            field.trailText = EDXUIKit.Txt(root, "Trail", 520, by, 612, 40, "", 30, EDXUIKit.Blush, TextAnchor.MiddleRight, FontStyle.Bold);
            field.statsText = EDXUIKit.Txt(root, "Tally", 520, by + 42, 612, 38, "", 22, EDXUIKit.Dim, TextAnchor.MiddleRight);
            EDXUIKit.Txt(root, "Key", 48, H - 56, 1084, 34, "^ the sheep is higher    v the sheep is lower    Same sheep as guess.etworks.xyz", 20, EDXUIKit.Dim, TextAnchor.MiddleLeft);

            EditorUtility.SetDirty(field);
            return root;
        }
    }
}
#endif
