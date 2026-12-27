# Startet den fertigen Bildschirmschoner auf einem echten Windows und prüft das Nötigste.
#   powershell -File pruefen.ps1 bin\Release\net48\ASCII-Aquarium.scr
param([string]$Schoner)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type -Namespace W -Name U -MemberDefinition '[DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y); [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e); [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();'
[void][W.U]::SetProcessDPIAware()
$Schoner = (Resolve-Path $Schoner).Path
$ziel = New-Item -ItemType Directory -Force pruefung
$script:fehler = 0
function Soll($ok, $text) { if ($ok) { Write-Host "::notice::ok $text" } else { Write-Host "::error::FEHLER $text"; $script:fehler++ } }
function Bild($name, $r) {
	$b = New-Object Drawing.Bitmap $r.Width, $r.Height; $g = [Drawing.Graphics]::FromImage($b)
	$g.CopyFromScreen($r.X, $r.Y, 0, 0, $b.Size); $b.Save("$ziel\$name.png")
	# Aquarium erkennen: viele verschiedene Farben, im Mittel blaugrün
	$f = @{}; $s = 0, 0, 0; $n = 0
	for ($y = 0; $y -lt $b.Height; $y += 3) { for ($x = 0; $x -lt $b.Width; $x += 3) { $p = $b.GetPixel($x, $y); $f[$p.ToArgb()] = 1; $s[0] += $p.R; $s[1] += $p.G; $s[2] += $p.B; $n++ } }
	return @{ Farben = $f.Count; R = [int]($s[0] / $n); G = [int]($s[1] / $n); B = [int]($s[2] / $n) }
}
function Starten($a) { $i = New-Object Diagnostics.ProcessStartInfo $Schoner, $a; $i.UseShellExecute = $false; [Diagnostics.Process]::Start($i) }
$schirm = [Windows.Forms.Screen]::PrimaryScreen.Bounds

# Vollbild, Ende durch Mausbewegung
[void][W.U]::SetCursorPos(200, 200); Start-Sleep 1
$p = Starten '/s'; Start-Sleep 25
Soll (-not $p.HasExited) 'laeuft nach 25 Sekunden noch'
$b = Bild 'vollbild' $schirm
Soll ($b.Farben -gt 800) "Vollbild zeigt das Aquarium: $($b.Farben) Farben, Mittel $($b.R)/$($b.G)/$($b.B)"
[void][W.U]::SetCursorPos(205, 203); Start-Sleep 1
Soll (-not $p.HasExited) 'ein kleiner Wackler beendet nicht'
[void][W.U]::SetCursorPos(400, 300); $aus = $p.WaitForExit(5000)
Soll $aus 'Mausbewegung beendet'
if (-not $aus) { $p.Kill() }

# Ende durch Taste
$p = Starten '/s'; Start-Sleep 8
[W.U]::keybd_event(0x20, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 120; [W.U]::keybd_event(0x20, 0, 2, [UIntPtr]::Zero)
$aus = $p.WaitForExit(5000); Soll $aus 'Taste beendet'
if (-not $aus) { $p.Kill() }

# Vorschau in einem fremden Fenster, Ende mit dem Fenster
$f = New-Object Windows.Forms.Form; $f.StartPosition = 'Manual'; $f.Location = New-Object Drawing.Point 100, 100; $f.ClientSize = New-Object Drawing.Size 304, 224; $f.TopMost = $true; $f.Show()
$p = Starten "/p $($f.Handle)"
for ($i = 0; $i -lt 150; $i++) { [Windows.Forms.Application]::DoEvents(); Start-Sleep -Milliseconds 100 }
$b = Bild 'vorschau' ($f.RectangleToScreen($f.ClientRectangle))
Soll ($b.Farben -gt 200) "Vorschau zeigt das Aquarium: $($b.Farben) Farben, Mittel $($b.R)/$($b.G)/$($b.B)"
$f.Close(); $f.Dispose(); $aus = $p.WaitForExit(5000); Soll $aus 'Vorschau endet mit dem Fenster'
if (-not $aus) { $p.Kill() }

# Einstellungen
$p = Starten '/c'; Start-Sleep 4
$p.Refresh(); Soll ($p.MainWindowTitle -eq 'ASCII-Aquarium') 'Einstellungen oeffnen sich'
[void](Bild 'einstellungen' $schirm)
if (-not $p.HasExited) { $p.Kill() }

exit [int]($script:fehler -gt 0)
