// Einstellungen liegen unter HKEY_CURRENT_USER\Software\ASCII-Aquarium
using System;
using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;
using Microsoft.Win32;

namespace AsciiAquarium
{
	enum Monitorwahl { Einzeln, Verbunden, Haupt }
	enum Lichtwahl { Szenen, Uhr }

	sealed class Einstellungen
	{
		const string Schluessel = @"Software\ASCII-Aquarium";

		public Monitorwahl Monitore = Monitorwahl.Einzeln;
		public Lichtwahl Licht = Lichtwahl.Szenen;
		public int Bilder = 30;

		public string LichtWort { get { return Licht == Lichtwahl.Uhr ? "uhr" : "szenen"; } }
		public string Frage() { return "licht=" + LichtWort + "&bilder=" + Bilder; }

		public static Einstellungen Lesen()
		{
			var e = new Einstellungen();
			using (RegistryKey k = Registry.CurrentUser.OpenSubKey(Schluessel))
			{
				if (k == null) return e;
				if (Enum.TryParse(k.GetValue("Monitore") as string, out Monitorwahl m) && Enum.IsDefined(typeof(Monitorwahl), m)) e.Monitore = m;
				if (Enum.TryParse(k.GetValue("Licht") as string, out Lichtwahl l) && Enum.IsDefined(typeof(Lichtwahl), l)) e.Licht = l;
				if (k.GetValue("Bilder") is int b && b >= 10 && b <= 144) e.Bilder = b;
			}
			return e;
		}

		public void Schreiben()
		{
			using (RegistryKey k = Registry.CurrentUser.CreateSubKey(Schluessel))
			{
				k.SetValue("Monitore", Monitore.ToString()); k.SetValue("Licht", Licht.ToString()); k.SetValue("Bilder", Bilder);
			}
		}
	}

	sealed class Einstellfenster : Form
	{
		static readonly int[] Raten = { 20, 30, 60 };
		readonly ComboBox _monitore, _licht, _bilder;

		public Einstellfenster()
		{
			Einstellungen e = Einstellungen.Lesen();
			SuspendLayout();
			AutoScaleDimensions = new SizeF(96, 96); AutoScaleMode = AutoScaleMode.Dpi;
			Font = SystemFonts.MessageBoxFont;
			Text = "ASCII-Aquarium"; Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
			FormBorderStyle = FormBorderStyle.FixedDialog; MaximizeBox = MinimizeBox = false; StartPosition = FormStartPosition.CenterScreen;
			ClientSize = new Size(440, 214);

			_monitore = Wahl("&Mehrere Monitore", 0, (int)e.Monitore, "Jeder ein eigenes Becken", "Verbunden, Fische schwimmen hinüber", "Nur der Hauptmonitor");
			_licht = Wahl("&Licht", 1, (int)e.Licht, "Wechselnde Szenen", "Tageslicht nach der Uhr");
			_bilder = Wahl("&Bilder je Sekunde", 2, Math.Max(0, Array.IndexOf(Raten, e.Bilder)), "20, besonders sparsam", "30, normal", "60, besonders flüssig");
			if (Array.IndexOf(Raten, e.Bilder) < 0) _bilder.SelectedIndex = 1;

			var info = new LinkLabel { Text = "Version " + Bausteine.Version + ", Quelltext auf GitHub", Location = new Point(16, 136), AutoSize = true };
			info.LinkArea = new LinkArea(info.Text.IndexOf("Quelltext", StringComparison.Ordinal), "Quelltext auf GitHub".Length);
			info.LinkClicked += (s, a) => Process.Start("https://github.com/janoverwaul/ascii-aquarium");
			Controls.Add(info);

			Button testen = Knopf("&Ausprobieren", 16, 120), ok = Knopf("OK", 236, 90), ab = Knopf("Abbrechen", 334, 90);
			testen.Click += (s, a) => { Speichern(); Process.Start(new ProcessStartInfo(Application.ExecutablePath, "/s") { UseShellExecute = false }); };
			ok.Click += (s, a) => { Speichern(); Close(); };
			ab.Click += (s, a) => Close();
			AcceptButton = ok; CancelButton = ab;
			ResumeLayout(false); PerformLayout();
		}

		ComboBox Wahl(string text, int zeile, int gewaehlt, params string[] werte)
		{
			int y = 16 + zeile * 38;
			Controls.Add(new Label { Text = text, Location = new Point(16, y + 4), AutoSize = true });
			var c = new ComboBox { DropDownStyle = ComboBoxStyle.DropDownList, Location = new Point(160, y), Width = 264 };
			c.Items.AddRange(werte); c.SelectedIndex = gewaehlt;
			Controls.Add(c);
			return c;
		}
		Button Knopf(string text, int x, int breite)
		{
			var b = new Button { Text = text, Location = new Point(x, 170), Size = new Size(breite, 30) };
			Controls.Add(b);
			return b;
		}
		void Speichern()
		{
			new Einstellungen { Monitore = (Monitorwahl)_monitore.SelectedIndex, Licht = (Lichtwahl)_licht.SelectedIndex, Bilder = Raten[_bilder.SelectedIndex] }.Schreiben();
		}
	}
}
