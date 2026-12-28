/*!
 * arten.js – Verzeichnis der Lebenswelten und die Dinge, die man einwerfen kann
 * Die Tiere, Pflanzen und Deko selbst stehen je Lebenswelt in welten/*.js
 *
 *   Aquarium.welt('teich', ({ zufall, hsl }) => ({
 *     name: 'Teich', wasser: 'klar',
 *     tiere: { … }, pflanzen: { … }, deko: { … }, szenen: [ … ]
 *   }));
 *
 * Alle Figuren sind neu gezeichnet. (c) 2026 Jan Overwaul – MIT
 */
(function (global) {
	'use strict';

	const zufall = (a, b) => a + Math.random() * (b - a);

	/** HSL (0–360, 0–1, 0–1) → [r, g, b] 0–255 */
	function hsl(h, s, l) {
		h = ((h % 360) + 360) % 360;
		const k = n => (n + h / 30) % 12;
		const a = s * Math.min(l, 1 - l);
		const f = n => 255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)));
		return [f(0), f(8), f(4)];
	}

	/*
	 * Welt
	 *   name       Anzeigename
	 *   wasser     Wasserfarbe, die zur Welt gehört (siehe WASSER in core.js)
	 *   breite     Spalten je Pflanzenplatz, Standard 6
	 *   huegel     Höhe der Dünen, Standard 1
	 *   fuelle     Anteil der Fläche, den Tiere belegen dürfen, Standard .05
	 *   sonne      Faktor auf das Tageslicht, Standard 1; unter .5 schläft nachts niemand
	 *   oberflaeche  false = man sieht keine Wasseroberfläche, schnee = Meeresschnee rieselt (0–1)
	 *   wahrzeichen  eine große Deko, die genau einmal im Becken steht, siehe tiefsee.js
	 *   dicht      Faktor auf den Bewuchs, dekodicht = auf die Deko, truebe = Faktor auf die Trübung, alle Standard 1
	 *
	 * Tier: Figur nach rechts, zu jeder Bildzeile eine gleich lange Farbzeile, Buchstaben aus palette()
	 *   dichte     Tiere je 1000 Zeichenzellen (mal Besatz-Regler), min/max begrenzen
	 *   tempo      Reisegeschwindigkeit in px/s
	 *   band       bevorzugte Tiefe, 0 = Oberfläche, 1 = Boden
	 *   schwarm    0–1, wie stark Artgenossen zusammenhalten
	 *   scheu, neugier  0–1
	 *   klein      zählt als Kleintier, Größe schwankt stärker
	 *   puff       Bild bei Angst (aufgeblasen oder im Haus)
	 *   bild2      zweites Bild für Flossen- oder Armschlag, schlag = Tempo dazu, farbe2 eigene Farben
	 *   steif      Körper schlängelt nicht
	 * Verhalten
	 *   beute      Anteil an den Beutefischen im Pflegemodus: wird gefressen und vermehrt sich
	 *   raeuber    der Räuber der Welt, höchstens eine Art
	 *   boden      läuft auf dem Grund
	 *   scheibe    sitzt innen an der Glasscheibe, hinter dem Algenbelag, und frisst ihn ab; huscht = in Schüben
	 *   qualle     treibt pulsierend
	 *   revier     verteidigt einen festen Platz
	 *   wohnt      Pflanzenart, in deren Nähe es bleibt und Schutz sucht
	 *   hoehle     schaut aus einer Deko mit hoehle heraus
	 *   pflegt     putzt größere Fische
	 *   atmet      holt ab und zu Luft an der Oberfläche
	 *   tarnt      nimmt die Farbe der Umgebung an, stößt bei Schreck Tinte aus
	 *   gast       kommt selten und zieht hinten vorbei; ab = nötige Spalten, bildKlein = Ersatz in schmalen Becken
	 *              oft = Häufigkeit, vorn = vor den Pflanzen, schlagweite = Schwanzschlag, atem = Luftblasen alle … s,
	 *              strahl = Scheinwerfer [Spalte, Zeile, Weite in px, Kraft], rast = hält unterwegs einmal an
	 *   leuchtet   Farbe des eigenen Lichts
	 *   laterne    Lichtpunkt an der Figur [Spalte, Zeile, Radius in px, Farbe]; lockt = zieht Kleintiere an
	 *   glueht     Farbbuchstaben, die im Dunkeln selbst leuchten; schillert = Buchstaben, die die Farbe wechseln
	 *   wellig     schlängelt stärker
	 *
	 * Pflanze
	 *   haeufig    Anteil an den Standorten
	 *   hoehe      Anteil der Wassertiefe, den sie ausgewachsen erreicht
	 *   triebe     Triebe je Standort, abstand in Zeichen
	 *   art        Wuchsform: band, feder, blatt, busch, gras, oder aus FORMEN in core.js
	 *   farben     [unten, oben]; varianten = mehrere solcher Paare
	 *   deckung    Neulinge verstecken sich hier
	 *   koralle    welkt nicht, sondern bleicht aus, und wird nie gestutzt; glut = leuchtet nachts
	 */
	const WELTEN = {}, FISCHE = {};

	/* sink: px/s abwärts, treibt: 0 = Oberfläche … 1 = Boden (Ruhelage) */
	const FREMDKOERPER = {
		stein:   { name: 'Stein', sink: 190, treibt: 1, bild: [' __ ', '(_:)'], farbe: [170, 170, 180] },
		muenze:  { name: 'Münze', sink: 60, treibt: 1, taumelt: true, bild: ['($)'], farbe: [255, 215, 90], glitzert: true },
		flasche: { name: 'Flaschenpost', sink: 35, treibt: .45, bild: ['[=~=]-'], farbe: [140, 230, 190] },
		ente:    { name: 'Quietscheente', sink: 0, treibt: 0, bild: ["  ('>", '\\_)_)'], farbe: [255, 220, 60] }
	};

	const PAARE = { '(': ')', ')': '(', '<': '>', '>': '<', '{': '}', '}': '{', '[': ']', ']': '[', '/': '\\', '\\': '/', '`': "'" };
	const spiegeln = z => [...z].reverse().map(c => PAARE[c] || c).join('');
	const umdrehen = z => [...z].reverse().join('');

	/** Bild + Farbzeilen auf gleiche Breite bringen und gespiegelte Fassung erzeugen */
	function figur(bild, farbe) {
		const b = Math.max(...bild.map(z => z.length));
		const r = bild.map(z => z.padEnd(b));
		// ein einzelner Buchstabe färbt die ganze Figur
		const f = typeof farbe === 'string' ? bild.map(() => farbe.repeat(b)) : (farbe || bild.map(() => '')).map(z => z.padEnd(b));
		return { b, h: r.length, rechts: r, links: r.map(spiegeln), fr: f, fl: f.map(umdrehen) };
	}
	for (const a of Object.values(FREMDKOERPER)) a.fig = figur(a.bild);

	/** meldet eine Lebenswelt an; def ist ein Objekt oder eine Funktion, die es liefert */
	function welt(id, def) {
		const w = Object.assign({ name: id, wasser: 'klar', breite: 6, huegel: 1, fuelle: .05, dicht: 1, dekodicht: 1, truebe: 1, sonne: 1, oberflaeche: true, schnee: 0, wahrzeichen: null, tiere: {}, pflanzen: {}, deko: {}, szenen: [] }, typeof def === 'function' ? def({ zufall, hsl }) : def, { id });
		for (const [art, a] of Object.entries(w.tiere)) {
			if (FISCHE[art] && FISCHE[art].welt !== id) { console.warn(`[Aquarium] Tierart "${art}" gibt es schon in "${FISCHE[art].welt}"`); delete w.tiere[art]; continue; }
			a.welt = id;
			a.fig = figur(a.bild, a.farbe);
			if (a.puff) a.figPuff = figur(a.puff, a.puffFarbe);
			if (a.bild2) a.fig2 = figur(a.bild2, a.farbe2 || a.farbe);
			if (a.bildKlein) a.figKlein = figur(a.bildKlein, a.farbe);
			if (a.bildAb) a.figAb = figur(a.bildAb, a.farbeAb);
			FISCHE[art] = a;
		}
		for (const d of [...Object.values(w.deko), ...(w.wahrzeichen ? [w.wahrzeichen] : [])]) { d.fig = figur(d.bild, d.farbzeilen); if (d.bildKlein) d.figKlein = figur(d.bildKlein); }
		WELTEN[id] = w;
		return w;
	}

	// FISCHE enthält die Tiere aller Welten
	global.AquariumArten = { WELTEN, FISCHE, FREMDKOERPER, welt, hsl, zufall, figur };
})(typeof window !== 'undefined' ? window : globalThis);
