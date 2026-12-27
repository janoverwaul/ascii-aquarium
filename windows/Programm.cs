// ASCII-Aquarium als Windows-Bildschirmschoner, (c) 2026 Jan Overwaul – MIT
//
// Windows startet einen Bildschirmschoner mit
//   /s          Vollbild
//   /p <hwnd>   kleine Vorschau im Einstellungsfenster
//   /c[:hwnd]   Einstellungen (auch ohne Angabe)
using System;
using System.Runtime.CompilerServices;
using System.Windows.Forms;

namespace AsciiAquarium
{
	static class Programm
	{
		[STAThread]
		static int Main(string[] args)
		{
			Bausteine.Anmelden(); // muss vor der ersten Berührung mit WebView2 passieren
			Application.EnableVisualStyles();
			Application.SetCompatibleTextRenderingDefault(false);

			string wort = args.Length > 0 ? args[0].Trim().ToLowerInvariant() : "/c", rest = args.Length > 1 ? args[1] : "";
			int doppel = wort.IndexOf(':');
			if (doppel > 0) { rest = wort.Substring(doppel + 1); wort = wort.Substring(0, doppel); }

			switch (wort.TrimStart('/', '-'))
			{
				case "s": Vollbild(); break;
				case "p": if (long.TryParse(rest, out long fenster) && fenster != 0) Vorschau(new IntPtr(fenster)); break;
				default: Application.Run(new Einstellfenster()); break;
			}
			return 0;
		}

		[MethodImpl(MethodImplOptions.NoInlining)]
		static void Vollbild() { Application.Run(new Schoner(Einstellungen.Lesen())); }

		[MethodImpl(MethodImplOptions.NoInlining)]
		static void Vorschau(IntPtr eltern)
		{
			// Das Fenster von Windows gibt die Skalierung vor, sonst passt die Größe nicht
			Win32.SetThreadDpiAwarenessContext(Win32.GetWindowDpiAwarenessContext(eltern));
			Application.Run(new Vorschaufenster(eltern, Einstellungen.Lesen()));
		}
	}
}
