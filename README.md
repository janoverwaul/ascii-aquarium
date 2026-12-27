# ASCII-Aquarium `>=='>`

Ein lebendiges Aquarium aus Textzeichen, das das ganze Browserfenster füllt. Reines JavaScript, keine Abhängigkeiten, kein Build.

*An interactive, full-window ASCII aquarium in plain JavaScript: schooling fish, real lighting, growing plants, algae to wipe off the glass, and a small Lotka–Volterra ecosystem. No dependencies, no build step – just open `index.html`. The user interface is in German.*

**[Live ausprobieren / Live demo](https://janoverwaul.github.io/ascii-aquarium/)**

**[Bildschirmschoner für Windows 11 / Windows screen saver](https://github.com/janoverwaul/ascii-aquarium/releases/latest)**

**Video auf YouTube:** [Demo, 2 Minuten](https://youtu.be/QKtxtbTYnms) · [Aquarium zum Laufenlassen, 1 Stunde / 1 hour](https://youtu.be/GuRMuyoE0Ko)

[![Mittag im klaren Wasser](bilder/mittag.jpg)](https://janoverwaul.github.io/ascii-aquarium/)

| Nacht | Schwarzwasser | Algen putzen |
|---|---|---|
| ![Nacht mit leuchtender Qualle](bilder/nacht.jpg) | ![Schwarzwasser](bilder/schwarzwasser.jpg) | ![Scheibe putzen](bilder/algen.jpg) |

## Starten

Direkt im Browser unter [janoverwaul.github.io/ascii-aquarium](https://janoverwaul.github.io/ascii-aquarium/), oder das Repository herunterladen und `index.html` öffnen. Ein Webserver ist nicht nötig.

## Was es kann

- **Dreizehn Tierarten:** Neonsalmler, Guppy, Goldfisch, Skalar, Kampffisch, Kugelfisch, Panzerwels, Garnele, Qualle, Raubbarsch, Antennenwels, große und kleine Schnecke
- **Verhalten:** Schwarm nach den Boids-Regeln, Revier, Scheu, Neugier, Eingewöhnung von Neulingen, Schlaf bei Nacht
- **Licht:** Tageszeit, verschiebbare Lampe mit Farbe und Kegel, Lichtstrahlen, Schatten, leuchtende Tiere
- **Pflanzen:** wachsen Zeichen für Zeichen nach Licht und weichen Fischen aus
- **Eingreifen:** streicheln, füttern, klopfen, jagen, locken, Dinge einwerfen, Kescher, Scheibe putzen
- **Fenstergröße:** der Besatz passt sich an, beim Verkleinern schwimmen Fische hinaus

### Zwei Modi

- **Unterhaltung** pflegt sich selbst. Keiner jagt, stirbt oder vermehrt sich, Pflanzen werden automatisch gestutzt.
- **Pflege** lebt: Räuber und Beute folgen einem einfachen Lotka-Volterra-Modell, Pflanzen welken und treiben neu aus, Algen überziehen die Scheibe.

## Tastatur

| Taste | Wirkung |
|---|---|
| `1`–`8` | Werkzeug wählen |
| `Leertaste` | Werkzeug am Zeiger ausführen |
| `N` / `O` | Fisch einsetzen / Gegenstand wechseln |
| `T` / `D` | Tag und Nacht / Lampe |
| `C` | Modus wechseln |
| `A` | Vorführung: Szenen wechseln von selbst |
| `Y` | Bildschirmschoner öffnen, `Esc` führt zurück |
| `P` / `M` | Pause / Bedienung ausblenden |
| `H` | alle Kürzel |

## Bildschirmschoner

### Für Windows 11

[`ASCII-Aquarium.scr` herunterladen](https://github.com/janoverwaul/ascii-aquarium/releases/latest), in einen festen Ordner legen, Rechtsklick, **Installieren**. Das ganze Aquarium steckt in dieser einen Datei, es lädt nichts aus dem Netz nach und überträgt keine Daten.

- **Mehrere Monitore:** jeder mit eigenem Becken, alle verbunden, oder nur der Hauptmonitor
- **Licht:** wechselnde Szenen oder Tageslicht nach der Uhr
- **Bildrate:** 20, 30 oder 60 Bilder je Sekunde

Die Datei ist nicht signiert. Warnt Windows beim ersten Start, hilft „Weitere Informationen“ und „Trotzdem ausführen“. Zum Entfernen in Windows einen anderen Bildschirmschoner wählen und die Datei löschen. Einstellungen liegen unter `HKEY_CURRENT_USER\Software\ASCII-Aquarium`, Zwischenspeicher unter `%LocalAppData%\ASCII-Aquarium`.

**Selbst bauen:** `dotnet build windows/ASCII-Aquarium.csproj -c Release` mit dem .NET SDK ab Version 8. Das Programm zeigt `schoner.html` in einer WebView2 von Microsoft, die zu Windows 11 gehört ([Lizenz der eingebetteten Bibliothek](windows/LIZENZ-WebView2.txt)).

### Im Browser

Die [Schoner-Seite](https://janoverwaul.github.io/ascii-aquarium/schoner.html) (`schoner.html`) zeigt nur das Becken, ohne Bedienung und Mauszeiger. Die Szenen wechseln in etwa 15 Minuten einmal durch. Ein Klick schaltet auf Vollbild.

| Zusatz in der Adresse | Wirkung |
|---|---|
| `?becken=getrennt` | jedes Fenster ist ein eigenes Becken (Standard) |
| `?becken=verbund` | die Fenster gehören zusammen, Fische schwimmen von einem ins andere |
| `platz=0`, `platz=1` … | Reihenfolge im Verbund von links nach rechts, sonst zählt die Lage der Fenster |
| `licht=uhr` | Tageslicht nach der Uhr statt wechselnder Szenen |
| `bilder=30` | höchstens so viele Bilder je Sekunde |

Mehrere Angaben verbindet `&`, zum Beispiel `schoner.html?becken=verbund&bilder=60`. Zum Ausprobieren zwei Fenster nebeneinander mit `?becken=verbund` öffnen, beide müssen sichtbar sein. Der Verbund braucht eine Webadresse, mit direkt geöffneten Dateien (`file://`) bleibt jedes Becken für sich.

## Video aufnehmen

Die [Aufnahme-Seite](https://janoverwaul.github.io/ascii-aquarium/aufnahme.html) (`aufnahme.html`) in Chrome oder Edge öffnen, Länge, Auflösung (bis 4K), Bildrate und Qualität wählen, starten. Die Vorführung wird Bild für Bild gerechnet und per WebCodecs direkt als MP4 gespeichert, möglichst mit dem Video-Encoder der Grafikkarte. Es wird nichts hochgeladen.

- **Tempo:** Auf einer RTX 4070 Super entstehen in 4K rund 100 Bilder je Sekunde, das ist gut dreimal so schnell wie Echtzeit.
- **Dateigröße in 4K mit 30 Bildern:** Qualität „hoch“ etwa 2,5 GB für 15 Minuten und 10 GB für eine Stunde, „normal“ etwa 6,4 GB für eine Stunde.
- **Länge:** Bis 15 Minuten kommt jede Szene einmal. Längere Videos laufen in Runden von etwa 15 Minuten, die Fische schwimmen dabei jedes Mal anders.
- Der Tab muss im Vordergrund bleiben, sonst bremst der Browser ihn aus.

## Aufbau

| Datei | Inhalt |
|---|---|
| `core.js` | Simulation, Licht, Zeichnen |
| `arten.js` | Figuren und Eigenschaften der Tiere, Pflanzen und Gegenstände |
| `vorfuehrung.js` | Szenen für den automatischen Wechsel |
| `ui.js`, `style.css` | Bedienleisten, Tastatur, Dialoge |
| `schoner.html`, `schoner.js` | Bildschirmschoner |
| `verbund.js` | verbindet Becken in mehreren Fenstern |
| `windows/` | Bildschirmschoner für Windows, C# mit WebView2 |
| `aufnahme.html`, `aufnahme.js`, `mp4.js` | Videoaufnahme |

Der Kern läuft auch ohne Bedienung auf jedem `<canvas>`:

```html
<canvas id="becken" style="width:100%;height:400px"></canvas>
<script src="arten.js"></script>
<script src="core.js"></script>
<script>
	const aq = new Aquarium(document.getElementById('becken'), { wasser: 'riff', stunde: 14 });
	aq.on('gefressen', e => console.log(e.art));
</script>
```

Alle Optionen mit Standardwerten und Grenzen stehen am Anfang von `core.js` (`STANDARD`, `GRENZEN`, `AUSWAHL`). `aq.setOptionen({ … })` ändert sie im laufenden Betrieb, `aq.destroy()` räumt auf.

Für eigene Aufnahmen legt die Option `groesse: [1920, 1080, 2]` eine feste Bildgröße fest (Breite, Höhe, Pixel je Einheit, hier also 4K). `aq.bild(1 / 30)` rechnet genau ein Bild weiter und hält die eigene Zeitschleife an.

### Erweitern

Eine neue Fischart ist ein weiterer Eintrag in `arten.js`: Figur nach rechts, gleich lange Farbzeilen, Palette und ein paar Werte für Tempo, Tiefe und Verhalten.

Eine neue Szene der Vorführung ist ein weiterer Eintrag in `SZENEN` in `vorfuehrung.js`: Name, Dauer, Blende und die Optionen, zu denen übergeblendet wird. Für Videos über 3 Minuten braucht sie zusätzlich Werte in `strecken()`.

### Eigenes Impressum

Wer die Seite selbst betreibt, legt neben `index.html` eine Datei `impressum.js` an. Dann erscheint in der Leiste „Allgemein“ ein Impressum-Knopf, ohne die Datei gibt es ihn nicht:

```js
window.AQUARIUM_IMPRESSUM = {
	zeilen: ['Vorname Nachname', 'Straße 1', '12345 Ort'],
	mail: 'mail@example.org'
};
```

## Vorbilder

Programm und Figuren sind neu geschrieben. Ideen stammen aus diesen Projekten:

- [asciiquarium](https://github.com/cmatsuoka/asciiquarium) von Kirk Baucom, Fork von Claudio Matsuoka (GPL-2.0-or-later)
- [Asciiquarium Redux](https://github.com/cognitivegears/asciiquarium_redux) von Nathaniel Byrd (GPL-2.0-or-later)
- [ASCII Fish Tank](https://github.com/Dev-Joel-S/ascii-fish-tank) von Joel Summa (MIT)
- [aquarium-ascii](https://github.com/Dan-Art-Projects/aquarium-ascii) von Dan-Art-Projects (MIT)
- [lifecycler](https://github.com/cxreiff/lifecycler) von cxreiff (MIT / Apache-2.0)
- [akvarium](https://github.com/lmas/akvarium) von lmas (GPL-3.0)
- [Boids](https://www.red3d.com/cwr/boids/) von Craig Reynolds

## Lizenz

[MIT](LICENSE) © 2026 Jan Overwaul
