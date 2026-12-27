// Eine WebView2 mit einem Aquarium. Alle Dateien kommen aus dem Programm, die Seite lädt nichts aus dem Netz.
using System;
using System.Drawing;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace AsciiAquarium
{
	sealed class Becken : IDisposable
	{
		// .example ist für Beispiele reserviert und zeigt nie auf eine echte Seite
		const string Adresse = "https://aquarium.example/";
		static readonly Color Wasser = Color.FromArgb(4, 18, 26);

		readonly Control _platz;
		WebView2 _web;

		/// <summary>Taste, Klick, Rad oder Berührung im Becken</summary>
		public event Action Eingabe;

		public Becken(Control platz) { _platz = platz; platz.BackColor = Wasser; }

		/// <summary>gemeinsame Umgebung; nur darin können sich verbundene Becken unterhalten</summary>
		public static async Task<CoreWebView2Environment> Umgebung(string ordner)
		{
			CoreWebView2Environment.SetLoaderDllFolderPath(Bausteine.Lader());
			// Becken sollen weiterlaufen, auch wenn Windows ein Fenster für verdeckt hält
			var o = new CoreWebView2EnvironmentOptions("--disable-features=CalculateNativeWinOcclusion --disable-background-timer-throttling --disable-renderer-backgrounding --disable-background-networking")
			{
				IsCustomCrashReportingEnabled = true // Absturzberichte bleiben auf dem Rechner
			};
			return await CoreWebView2Environment.CreateAsync(null, Bausteine.Ordner(ordner), o);
		}

		public async Task Starten(Task<CoreWebView2Environment> umgebung, string frage, double zoom = 1)
		{
			try
			{
				CoreWebView2Environment env = await umgebung;
				if (_platz.IsDisposed) return;
				_web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Wasser, TabStop = false };
				_platz.Controls.Add(_web);
				await _web.EnsureCoreWebView2Async(env);
				if (_platz.IsDisposed) return;
				CoreWebView2 w = _web.CoreWebView2;

				CoreWebView2Settings s = w.Settings;
				s.AreDefaultContextMenusEnabled = s.AreDevToolsEnabled = s.IsStatusBarEnabled = s.IsZoomControlEnabled = false;
				s.AreBrowserAcceleratorKeysEnabled = s.AreDefaultScriptDialogsEnabled = s.IsSwipeNavigationEnabled = s.IsPinchZoomEnabled = false;
				s.IsReputationCheckingRequired = false; // SmartScreen müsste sonst nachfragen, hier gibt es nur eigene Dateien

				w.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
				w.WebResourceRequested += (q, e) => e.Response = Antwort(env, e.Request.Uri);
				w.NewWindowRequested += (q, e) => e.Handled = true;
				w.WebMessageReceived += (q, e) => Eingabe?.Invoke();
				await w.AddScriptToExecuteOnDocumentCreatedAsync("for (const n of ['keydown', 'pointerdown', 'wheel']) addEventListener(n, () => chrome.webview.postMessage(n), { capture: true, passive: true });");
				_web.ZoomFactor = zoom;
				w.Navigate(Adresse + "schoner.html?" + frage);
			}
			catch (Exception e) when (!(e is ObjectDisposedException))
			{
				if (!_platz.IsDisposed) Melden(e is WebView2RuntimeNotFoundException
					? "Die Microsoft Edge WebView2-Laufzeit fehlt.\nSie gehört zu Windows 11 und lässt sich bei Microsoft kostenlos nachladen."
					: "Das Aquarium konnte nicht starten:\n" + e.Message);
			}
		}

		static CoreWebView2WebResourceResponse Antwort(CoreWebView2Environment env, string adresse)
		{
			var u = new Uri(adresse);
			string name = u.AbsolutePath.TrimStart('/');
			byte[] inhalt = u.Host == "aquarium.example" ? Bausteine.Lesen("web/" + name) : null;
			if (inhalt == null) return env.CreateWebResourceResponse(null, 404, "Not Found", "");
			string typ = name.EndsWith(".html") ? "text/html" : name.EndsWith(".css") ? "text/css" : "text/javascript";
			return env.CreateWebResourceResponse(new MemoryStream(inhalt), 200, "OK", "Content-Type: " + typ + "; charset=utf-8");
		}

		void Melden(string text)
		{
			_platz.Controls.Clear();
			_platz.Controls.Add(new Label { Dock = DockStyle.Fill, Text = text, ForeColor = Color.FromArgb(241, 230, 205), TextAlign = ContentAlignment.MiddleCenter, Font = new Font("Consolas", 14) });
		}

		public void Dispose() { _web?.Dispose(); _web = null; }
	}
}
