using System;
using System.Runtime.InteropServices;

namespace AsciiAquarium
{
	static class Win32
	{
		[StructLayout(LayoutKind.Sequential)]
		public struct Rechteck { public int Links, Oben, Rechts, Unten; }

		[DllImport("user32.dll")] public static extern short GetAsyncKeyState(int taste);
		[DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr fenster, out Rechteck r);
		[DllImport("user32.dll")] public static extern bool IsWindow(IntPtr fenster);
		[DllImport("user32.dll")] public static extern IntPtr GetWindowDpiAwarenessContext(IntPtr fenster);
		[DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr kontext);
	}
}
