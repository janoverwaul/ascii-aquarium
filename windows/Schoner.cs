// Vollbild: ein Fenster je Monitor, Ende bei der ersten Eingabe
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Linq;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Win32;

namespace AsciiAquarium
{
	sealed class Schoner : ApplicationContext
	{
		const int Wackeln = 12; // so viele Pixel darf sich die Maus bewegen, ohne dass es zählt

		readonly Einstellungen _e;
		readonly List<Form> _fenster = new List<Form>();
		readonly List<Becken> _becken = new List<Becken>();
		readonly Timer _wache = new Timer { Interval = 40 }, _umbau = new Timer { Interval = 1500 };
		readonly HashSet<int> _gehalten = new HashSet<int>();
		Task<CoreWebView2Environment> _umgebung;
		Point _maus;
		int _start, _mausZeit;
		bool _ende;

		public Schoner(Einstellungen e)
		{
			_e = e;
			// Was beim Start schon gedrückt ist, zählt erst nach dem Loslassen
			for (int k = 1; k < 255; k++) if (Gedrueckt(k)) _gehalten.Add(k);
			Cursor.Hide();
			Aufbauen();
			_maus = Cursor.Position; _start = _mausZeit = Environment.TickCount;
			_wache.Tick += (s, a) => Wachen();
			_wache.Start();
			_umbau.Tick += (s, a) => { _umbau.Stop(); Abbauen(); Aufbauen(); };
			SystemEvents.DisplaySettingsChanged += MonitoreGeaendert;
		}

		void Aufbauen()
		{
			Screen[] monitore = Screen.AllScreens.OrderBy(m => m.Bounds.Left).ThenBy(m => m.Bounds.Top).ToArray();
			for (int i = 0; i < monitore.Length; i++)
			{
				var f = new Fenster { Bounds = monitore[i].Bounds };
				_fenster.Add(f);
				f.Show();
				f.Bounds = monitore[i].Bounds; // nach dem Anzeigen gilt die Skalierung des Monitors
				if (_e.Monitore == Monitorwahl.Haupt && !monitore[i].Primary) { f.BackColor = Color.Black; continue; }
				if (_umgebung == null) _umgebung = Becken.Umgebung("WebView2"); // erst mit einem Fenster, sonst fehlt der Rückweg in diesen Thread
				var b = new Becken(f);
				b.Eingabe += Beenden;
				_becken.Add(b);
				string frage = _e.Frage() + (_e.Monitore == Monitorwahl.Verbunden && monitore.Length > 1 ? "&becken=verbund&platz=" + i : "");
				_ = b.Starten(_umgebung, frage);
			}
			if (_fenster.Count > 0) _fenster[0].Activate();
		}

		void Abbauen()
		{
			foreach (Becken b in _becken) b.Dispose();
			foreach (Form f in _fenster) f.Dispose();
			_becken.Clear(); _fenster.Clear();
			_umgebung = null;
		}

		// Monitor an, aus oder umgestellt: kurz abwarten, dann neu verteilen
		void MonitoreGeaendert(object s, EventArgs e) { _umbau.Stop(); _umbau.Start(); }

		static bool Gedrueckt(int taste) { return (Win32.GetAsyncKeyState(taste) & 0x8000) != 0; }

		// WebView2 behält Tasten und Maus für sich, deshalb wird hier nachgesehen
		void Wachen()
		{
			int jetzt = Environment.TickCount;
			for (int k = 1; k < 255; k++)
			{
				if (!Gedrueckt(k)) _gehalten.Remove(k);
				else if (!_gehalten.Contains(k)) { Beenden(); return; }
			}
			Point m = Cursor.Position;
			if (jetzt - _start < 600) { _maus = m; return; }
			if (Math.Abs(m.X - _maus.X) > Wackeln || Math.Abs(m.Y - _maus.Y) > Wackeln) { Beenden(); return; }
			// langsames Wandern (Tisch, Sensor) soll nichts auslösen
			if (jetzt - _mausZeit > 2000) { _maus = m; _mausZeit = jetzt; }
		}

		void Beenden()
		{
			if (_ende) return;
			_ende = true;
			_wache.Stop(); _umbau.Stop();
			SystemEvents.DisplaySettingsChanged -= MonitoreGeaendert;
			foreach (Form f in _fenster) f.Hide(); // sofort weg, aufgeräumt wird danach
			Abbauen();
			Cursor.Show();
			ExitThread();
		}

		sealed class Fenster : Form
		{
			public Fenster()
			{
				FormBorderStyle = FormBorderStyle.None; StartPosition = FormStartPosition.Manual; AutoScaleMode = AutoScaleMode.None;
				ShowInTaskbar = false; TopMost = true; Text = "ASCII-Aquarium"; BackColor = Color.FromArgb(4, 18, 26);
			}
		}
	}

	/// <summary>Kleine Vorschau im Fenster „Bildschirmschonereinstellungen“</summary>
	sealed class Vorschau : ApplicationContext
	{
		readonly IntPtr _eltern;
		readonly Timer _wache = new Timer { Interval = 300 };
		readonly Kind _kind;
		readonly Becken _becken;

		public Vorschau(IntPtr eltern, Einstellungen e)
		{
			_eltern = eltern;
			Win32.GetClientRect(eltern, out Win32.Rechteck r);
			_kind = new Kind(eltern) { Bounds = new Rectangle(0, 0, r.Rechts, r.Unten) };
			_becken = new Becken(_kind);
			_kind.CreateControl();
			// Windows schließt nur sein eigenes Fenster, die Vorschau muss selbst merken, wann Schluss ist
			_wache.Tick += (s, a) => { if (!Win32.IsWindow(_eltern)) { _wache.Stop(); _becken.Dispose(); _kind.Dispose(); ExitThread(); } };
			_wache.Start();
			_ = _becken.Starten(Becken.Umgebung("Vorschau"), "licht=" + e.LichtWort + "&bilder=20", .4);
		}

		/// <summary>liegt als Kind in einem Fenster eines fremden Programms</summary>
		sealed class Kind : Control
		{
			readonly IntPtr _eltern;
			public Kind(IntPtr eltern) { _eltern = eltern; }
			protected override CreateParams CreateParams { get { CreateParams p = base.CreateParams; p.Parent = _eltern; return p; } }
		}
	}
}
