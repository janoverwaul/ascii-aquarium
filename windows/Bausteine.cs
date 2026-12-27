// Holt die eingebetteten Teile aus der eigenen Datei: WebView2-Bibliotheken und die Dateien des Aquariums
using System;
using System.Collections.Generic;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;

namespace AsciiAquarium
{
	static class Bausteine
	{
		static readonly Assembly Ich = Assembly.GetExecutingAssembly();

		public static string Version { get { Version v = Ich.GetName().Version; return v.Major + "." + v.Minor + "." + v.Build; } }

		/// <summary>eigener Ordner unter %LocalAppData%</summary>
		public static string Ordner(string teil)
		{
			string pfad = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "ASCII-Aquarium", teil);
			Directory.CreateDirectory(pfad);
			return pfad;
		}

		public static void Anmelden()
		{
			var geladen = new Dictionary<string, Assembly>();
			AppDomain.CurrentDomain.AssemblyResolve += (s, e) =>
			{
				// jede Bibliothek nur einmal laden, sonst gäbe es ihre Typen doppelt
				string name = new AssemblyName(e.Name).Name;
				lock (geladen)
				{
					if (geladen.TryGetValue(name, out Assembly a)) return a;
					byte[] dll = Lesen("dll/" + name + ".dll");
					return dll == null ? null : geladen[name] = Assembly.Load(dll);
				}
			};
		}

		public static byte[] Lesen(string name)
		{
			using (Stream s = Ich.GetManifestResourceStream(name))
			{
				if (s == null) return null;
				using (var m = new MemoryStream()) { s.CopyTo(m); return m.ToArray(); }
			}
		}

		/// <summary>Der kleine Lader von WebView2 ist kein .NET und muss als Datei vorliegen. Liefert seinen Ordner.</summary>
		public static string Lader()
		{
			string art = RuntimeInformation.ProcessArchitecture == Architecture.Arm64 ? "arm64" : "x64";
			byte[] dll = Lesen("lader/" + art);
			string ordner = Ordner(Path.Combine("lader", Version + "-" + art)), datei = Path.Combine(ordner, "WebView2Loader.dll");
			if (!Gleich(datei, dll))
			{
				try { File.WriteAllBytes(datei, dll); }
				catch (IOException) { if (!Gleich(datei, dll)) throw; } // ein zweiter Start war schneller
			}
			return ordner;
		}

		static bool Gleich(string datei, byte[] soll)
		{
			if (!File.Exists(datei)) return false;
			byte[] ist = File.ReadAllBytes(datei);
			if (ist.Length != soll.Length) return false;
			for (int i = 0; i < ist.Length; i++) if (ist[i] != soll[i]) return false;
			return true;
		}
	}
}
