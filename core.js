/*!
 * core.js – Kern des ASCII-Aquariums, Version 0.7.0
 * Simulation, Licht und Zeichnen auf einem Canvas, ohne Abhängigkeiten.
 *
 *   <script src="arten.js"></script>
 *   <script src="core.js"></script>
 *   <script src="welten/suesswasser.js"></script>
 *   <script>
 *     const aq = new Aquarium(document.querySelector('canvas'), { besatz: 1 });
 *     aq.on('gefressen', e => console.log(e.art));
 *   </script>
 *
 * (c) 2026 Jan Overwaul – MIT
 */
(function (global) {
	'use strict';

	const { WELTEN, FISCHE, FREMDKOERPER, hsl } = global.AquariumArten;
	const VERSION = '0.7.0';

	const STANDARD = {
		// Modus: 'unterhaltung' pflegt sich selbst, 'pflege' lebt, stirbt und veralgt
		modus: 'unterhaltung', lebenstempo: 1, vermehrung: 1, raeuberhunger: 1, algen: 1,
		// Allgemein
		tempo: 1, besatz: 1, zeichen: 0, leuchten: .5, maxDpr: 1.75, groesse: null, raster: false, gefuehle: true, versatz: 0,
		// Lebenswelt, siehe welten/
		welt: 'suesswasser',
		// Umgebung
		tagmodus: 'manuell', stunde: 15, lampe: true, lampeHell: 1, lampeX: .3, lampeBreite: .55, lampeFarbe: '#ffe2b0',
		wasser: 'klar', truebung: .35, stroemung: .5, blasen: .5, bewuchs: .65, wachstum: 1, deko: .5,
		// Sozialverhalten
		zusammenhalt: 1, ausrichtung: 1, abstand: 1, scheu: 1, neugier: 1, revier: 1, eingewoehnung: 40, raeuber: false,
		// Interaktion
		werkzeug: 'streicheln', koerper: 'stein',
		// vom Nutzer eingesetzte (+) oder herausgefangene (–) Fische
		extra: {}
	};

	const GRENZEN = {
		lebenstempo: [.2, 5], vermehrung: [.2, 3], raeuberhunger: [.2, 3], algen: [0, 8],
		tempo: [0, 3], besatz: [0, 2.5], zeichen: [0, 30], maxDpr: [1, 4], versatz: [0, 9999], leuchten: [0, 1], stunde: [0, 24], lampeHell: [0, 2], lampeX: [0, 1],
		lampeBreite: [.15, 1.6], truebung: [0, 2], stroemung: [0, 2], blasen: [0, 2], bewuchs: [0, 1], wachstum: [0, 40], deko: [0, 1],
		zusammenhalt: [0, 3], ausrichtung: [0, 3], abstand: [0, 3], scheu: [0, 2], neugier: [0, 2], revier: [0, 2], eingewoehnung: [5, 180]
	};
	const WERKZEUGE = ['streicheln', 'fuettern', 'klopfen', 'jagen', 'locken', 'einwerfen', 'kescher', 'putzen'];
	const AUSWAHL = { modus: ['unterhaltung', 'pflege'], tagmodus: ['manuell', 'uhr', 'zyklus'], wasser: ['klar', 'riff', 'schwarzwasser', 'tiefsee', 'monitor'], werkzeug: WERKZEUGE, koerper: Object.keys(FREMDKOERPER) };

	const WASSER = {
		klar:          { oben: [70, 185, 215], unten: [16, 62, 120], sand: [225, 195, 140] },
		riff:          { oben: [50, 205, 215], unten: [44, 40, 140], sand: [245, 222, 185] },
		schwarzwasser: { oben: [205, 145, 65], unten: [70, 34, 18], sand: [165, 125, 85] },
		tiefsee:       { oben: [40, 104, 175], unten: [22, 38, 105], sand: [165, 165, 190] },
		monitor:       { oben: [110, 190, 120], unten: [30, 80, 45], sand: [190, 210, 170], mono: true }
	};

	// Schrift ohne Ligaturen – sonst würden Zeichenpaare wie "=>" verschmelzen
	const SCHRIFT = 'Consolas, Menlo, "DejaVu Sans Mono", "Liberation Mono", "Courier New", monospace';
	const RAMPE = '  ..,::;-=+*#';

	const ZU = { links: false, rechts: false };

	const kl = (v, a, b) => v < a ? a : v > b ? b : v;
	const zf = (a, b) => a + Math.random() * (b - a);
	const hash = (n, s) => { const x = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
	const sanft = (a, b, x) => { x = kl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
	const hexRgb = h => { const n = parseInt(String(h).slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };

	/*
	 * Wuchsformen fester Korallen. Jede liefert für eine Höhe n (Zeilen) und einen festen Zufall z(k)
	 * die Zellen [dx, Zeile über Grund, Zeichen, Farbanteil 0–1, Auslenkung, Phase].
	 */
	const FORMEN = {
		hirn(n, z) {
			const l = [], rx = n * 1.75 + 1;
			for (let y = 0; y < n; y++) {
				const w = Math.max(1, Math.round(rx * Math.sqrt(1 - (y / n) ** 2)));
				for (let x = -w; x <= w; x++) {
					const v = Math.sin(x * .9 + Math.sin(y * 1.9 + z(1) * 6) * 1.7 + z(2) * 6), rand = Math.abs(x) === w;
					l.push([x, y, rand ? (x < 0 ? '(' : ')') : y === n - 1 ? '~' : v > .45 ? '~' : v > -.2 ? 'S' : v > -.7 ? '(' : ')', (rand ? .3 : .45 + v * .4) * (.6 + .4 * y / n) + .1]);
				}
			}
			return l;
		},
		geweih(n, z) {
			const l = [], arme = 4 + Math.round(z(1) * 3);
			for (let a = 0; a < arme; a++) {
				const q = arme > 1 ? a / (arme - 1) * 2 - 1 : 0, h = Math.max(1, Math.round(n * (1 - Math.abs(q) * .35 - z(a + 20) * .25)));
				let x = q * 1.5;
				for (let y = 0; y < h; y++) {
					const st = q * 1.5 * Math.max(.15, 1 - y / n) + (z(a * 9 + y + 40) - .5) * .5, neu = x + st;
					l.push([x, y, y === h - 1 ? 'o' : st > .4 ? '/' : st < -.4 ? '\\' : '|', y === h - 1 ? 1.15 : .1 + .75 * y / n]);
					// kurze Seitenzweige
					if (y > 0 && y < h - 1 && z(a * 7 + y + 80) > .5) { const r = z(a * 5 + y + 90) > .5 ? 1 : -1; l.push([x + r, y, r > 0 ? '/' : '\\', .3 + .6 * y / n], [x + r * 2, y + 1, "'", 1]); }
					x = neu;
				}
			}
			return l;
		},
		faecher(n, z) {
			const l = [[0, 0, '|', 0, 0], [0, 1, '|', 0, .05]], m = n - 1;
			for (let y = 1; y < n; y++) {
				const v = (y - 1) / Math.max(1, m), w = Math.round(m * 1.15 * Math.sqrt(Math.max(0, 1 - (v * 1.7 - .8) ** 2 / 1.0)));
				for (let x = -w; x <= w; x++) {
					const rand = Math.abs(x) === w || y === n - 1, ast = Math.atan2(x / 2, y) * 11 + z(1) * 6, rippe = Math.abs(Math.sin(ast)) < .4;
					if (!rand && !rippe && z(x * 13 + y * 57) > .6) continue;
					l.push([x, y, rippe ? (x > y * .3 ? '/' : x < -y * .3 ? '\\' : '|') : rand ? '*' : ':', (rippe ? .15 : .45) + .55 * v, y / n]);
				}
			}
			return l;
		},
		tisch(n, z) {
			const l = [], w = Math.round(n * 1.9) + 2;
			for (let y = 0; y < n - 1; y++) { const k = y === n - 2 ? 2 : 1; for (let x = -k; x <= k; x++) l.push([x, y, x < 0 ? '\\' : x > 0 ? '/' : '|', .05 + .3 * y / n]); }
			for (let x = -w; x <= w; x++) {
				const rand = Math.abs(x) === w;
				l.push([x, n - 1, rand ? (x < 0 ? '\\' : '/') : "#%#&"[Math.floor(z(x + 60) * 4)], .4 + .25 * z(x + 90)]);
				if (!rand) l.push([x, n, ",.'^*"[Math.floor(z(x + 160) * 5)], 1]);
			}
			return l;
		},
		roehre(n, z) {
			const l = [], m = 3 + Math.round(z(1) * 2);
			for (let k = 0; k < m; k++) {
				const mitte = (k - (m - 1) / 2) * 4 + Math.round(z(k + 9) - .5), h = Math.max(1, Math.round(n * (.5 + .5 * z(k + 3))));
				for (let y = 0; y < h; y++) l.push([mitte - 1, y, '|', .25 + .4 * y / n], [mitte, y, z(k * 11 + y) > .5 ? ':' : '.', .05 + .2 * y / n], [mitte + 1, y, '|', .4 + .5 * y / n]);
				l.push([mitte - 1, h, '(', 1], [mitte, h, '_', .9], [mitte + 1, h, ')', 1]);
			}
			return l;
		},
		wuermer(n, z) {
			const l = [], m = 5 + Math.round(z(1) * 3);
			for (let k = 0; k < m; k++) {
				const x = Math.round((k - (m - 1) / 2) * 1.8), h = Math.max(1, Math.round(n * (.5 + .5 * z(k + 3)))), ph = z(k + 20) * 2;
				for (let y = 0; y < h; y++) l.push([x, y, z(k * 11 + y) > .8 ? ':' : '|', .02, y / n, ph]);
				l.push([x, h, '@', 1, 1, ph], [x, h + 1, z(k + 30) > .5 ? '*' : '"', 1.1, 1, ph]);
			}
			return l;
		},
		anemone(n, z) {
			const l = [], m = 11;
			for (let x = -4; x <= 4; x++) l.push([x, 0, Math.abs(x) === 4 ? (x < 0 ? '(' : ')') : '#', .05]);
			for (let k = 0; k < m; k++) {
				const q = k / (m - 1) * 2 - 1, h = Math.max(1, Math.round(n * (1 - q * q * .45)));
				for (let y = 1; y <= h; y++) l.push([q * (4 + y * .9), y, y === h ? 'o' : q > .45 ? '/' : q < -.45 ? '\\' : (y + k) % 2 ? '(' : ')', y === h ? 1.15 : .25 + .5 * y / h, 1.5 * y / n, k * .8 + z(k) * 1.5]);
			}
			return l;
		}
	};

	class Aquarium {
		constructor(canvas, optionen = {}) {
			if (!canvas || !canvas.getContext) throw new Error('[Aquarium] Es wird ein <canvas> gebraucht.');
			if (canvas._aquarium) canvas._aquarium.destroy();
			canvas._aquarium = this;
			this.canvas = canvas;
			this.ctx = canvas.getContext('2d', { alpha: false });
			this._hoerer = {};
			this._gewarnt = {};
			if (!Object.keys(WELTEN).length) throw new Error('[Aquarium] Es fehlt eine Lebenswelt, z. B. <script src="welten/suesswasser.js">.');
			this.o = Object.assign({}, STANDARD, { extra: {} });
			if (!WELTEN[this.o.welt]) this.o.welt = Object.keys(WELTEN)[0];
			this.welt = WELTEN[this.o.welt];
			this.t = 0;
			this.pause = false;
			// Verbindung zu Nachbarbecken, siehe verbund.js; ohne sie ist das Becken links und rechts zu
			this.verbund = null;
			this.fische = []; this.futter = []; this.blasen = []; this.wellen = []; this.zeichen = []; this.dinge = []; this.gaeste = [];
			// bepflanzt = Welt, die gerade im Sand steht; bau = 0 (eingezogen) bis 1 (steht)
			this.bepflanzt = null; this.bau = 1; this._beete = {};
			this.pflanzen = []; this.dekos = [];
			this.zeiger = { x: 0, y: 0, da: false, gedrueckt: false, tempo: 0, ruhe: 0 };
			this._wellenNr = 0;
			this.naehr = 0; this.algenAnteil = 0; this.verlauf = [];
			this._bild = [0, 1, 2, 3].map(() => document.createElement('canvas'));
			this.setOptionen(optionen);
			this._groesse();
			this._besatz(true);
			this._beob = new ResizeObserver(() => this._groesse());
			this._beob.observe(canvas);
			this._zeigerAn();
			this._takt = this._takt.bind(this);
			this._raf = requestAnimationFrame(this._takt);
		}

		/* ---------- Optionen und Ereignisse ---------- */

		setOptionen(neu) {
			const alt = this.o.zeichen, altDpr = this.o.maxDpr + '|' + this.o.groesse, altModus = this.o.modus, altVersatz = this.o.versatz, altWelt = this.o.welt;
			for (const [k, v] of Object.entries(neu || {})) {
				if (!(k in STANDARD)) { this._warnen(k, `unbekannte Option "${k}"`); continue; }
				let w = v;
				if (k === 'welt') {
					if (!WELTEN[v]) { this._warnen('welt' + v, `Lebenswelt "${v}" gibt es nicht`); continue; }
				} else if (GRENZEN[k]) {
					if (!Number.isFinite(+v)) { this._warnen(k, `"${k}" braucht eine Zahl`); w = STANDARD[k]; }
					w = kl(+w, ...GRENZEN[k]);
				} else if (AUSWAHL[k]) {
					if (!AUSWAHL[k].includes(v)) { this._warnen(k, `"${k}" kennt "${v}" nicht`); w = STANDARD[k]; }
				} else if (k === 'lampeFarbe') {
					if (!/^#[0-9a-f]{6}$/i.test(v)) { this._warnen(k, 'lampeFarbe braucht #rrggbb'); w = STANDARD[k]; }
				} else if (k === 'groesse') {
					// feste Bildgröße [Breite, Höhe, Pixel je Einheit] für Aufnahmen, null = Größe des Canvas
					w = Array.isArray(v) && v.length === 3 && v.every(n => n > 0) ? v.map(Number) : null;
				} else if (k === 'extra') {
					w = {};
					for (const a in v || {}) if (FISCHE[a] && Number.isFinite(v[a])) w[a] = kl(Math.round(v[a]), -80, 40);
				} else w = !!v;
				this.o[k] = w;
			}
			if (this.o.welt !== altWelt) {
				this.welt = WELTEN[this.o.welt];
				if (!('wasser' in neu)) this.o.wasser = this.welt.wasser;
				if (this.cols) this._weltWechsel();
			}
			if (this.cols) {
				if (this.o.zeichen !== alt || this.o.maxDpr + '|' + this.o.groesse !== altDpr) this._groesse();
				if (this.o.modus !== altModus) this._modusWechsel();
				if (this.o.versatz !== altVersatz) { this._beete = {}; this._sandboden(); this._bepflanzen(); }
				if ('bewuchs' in neu || 'deko' in neu) this._bepflanzen();
			}
			this._melden('optionen', { optionen: this.getOptionen() });
			return this;
		}
		getOptionen() { return Object.assign({}, this.o, { extra: Object.assign({}, this.o.extra) }); }
		_warnen(k, text) { if (!this._gewarnt[k]) { this._gewarnt[k] = 1; console.warn('[Aquarium] ' + text); } }

		on(name, fn) { (this._hoerer[name] = this._hoerer[name] || []).push(fn); return this; }
		off(name, fn) { this._hoerer[name] = fn ? (this._hoerer[name] || []).filter(f => f !== fn) : []; return this; }
		_melden(name, detail = {}) {
			for (const fn of this._hoerer[name] || []) try { fn(detail); } catch (e) { console.error('[Aquarium]', e); }
			this.canvas.dispatchEvent(new CustomEvent('aquarium:' + name, { bubbles: true, detail: Object.assign({ instanz: this }, detail) }));
		}

		destroy() {
			if (this._weg) return;
			this._weg = true;
			cancelAnimationFrame(this._raf);
			this._beob.disconnect();
			for (const [z, n, f] of this._lauscher) z.removeEventListener(n, f);
			this._hoerer = {};
			if (this.canvas._aquarium === this) delete this.canvas._aquarium;
		}

		/* ---------- Raster und Fenstergröße ---------- */

		_groesse() {
			const fest = this.o.groesse, r = fest ? { width: fest[0], height: fest[1] } : this.canvas.getBoundingClientRect();
			const W = Math.max(120, r.width), H = Math.max(120, r.height);
			const px = this.o.zeichen >= 8 ? this.o.zeichen : kl(Math.round(Math.sqrt(W * H) / 78), 11, 20);
			const dpr = fest ? fest[2] : Math.min(global.devicePixelRatio || 1, this.o.maxDpr);
			if (W === this.W && H === this.H && px === this.px && dpr === this.dpr) return;
			const altH = this.H, altU = this.cols ? this.unten : 0;
			this.W = W; this.H = H; this.px = px; this.dpr = dpr;
			this.canvas.width = Math.round(W * dpr);
			this.canvas.height = Math.round(H * dpr);
			this.ctx.font = `${px}px ${SCHRIFT}`;
			this.cw = this.ctx.measureText('M'.repeat(50)).width / 50;
			this.ch = Math.round(px * 1.18);
			const alteAlgen = this.alge, ac = this.cols, ar = this.rows;
			this.cols = Math.ceil(W / this.cw);
			this.rows = Math.ceil(H / this.ch);
			const n = this.cols * this.rows;
			this.zch = new Uint8Array(n).fill(32);
			this.L = new Float32Array(n * 3);
			this.strahl = new Float32Array(n);
			this.alge = new Float32Array(n);
			this.saat = new Float32Array(n);
			for (let i = 0; i < n; i++) this.saat[i] = hash(i % this.cols, 91 + (i / this.cols | 0)) > .985 ? .05 : 0;
			if (alteAlgen) for (let y = 0; y < Math.min(ar, this.rows); y++) for (let x = 0; x < Math.min(ac, this.cols); x++) this.alge[y * this.cols + x] = alteAlgen[y * ac + x];
			this._umbau = true;
			this.dach = new Float32Array(this.cols).fill(1e9);
			this.dachNeu = new Float32Array(this.cols).fill(1e9);
			this.oben = this.ch * 2.5;
			this.sandH = Math.max(3, Math.round(this.rows * .07));
			this._sandboden();
			this.unten = (this.rows - this.sandH) * this.ch;
			const [glyph, farb, grund, schein] = this._bild;
			glyph.width = this.canvas.width; glyph.height = this.canvas.height;
			farb.width = grund.width = this.cols; farb.height = grund.height = this.rows;
			schein.width = Math.ceil(W / 7); schein.height = Math.ceil(H / 7);
			this.farbB = farb.getContext('2d').createImageData(this.cols, this.rows);
			this.grundB = grund.getContext('2d').createImageData(this.cols, this.rows);
			this.farbB.data.fill(255); this.grundB.data.fill(255);
			// In der Höhe rückt alles mit, in der Breite wird das Becken abgeschnitten oder verlängert
			if (altH) {
				const f = (this.unten - this.oben) / Math.max(1, altU - this.oben);
				for (const liste of [this.fische, this.futter, this.blasen, this.dinge])
					for (const e of liste) { e.y = this.oben + (e.y - this.oben) * f; if (e.wy) e.wy = this.oben + (e.wy - this.oben) * f; }
				this.dinge = this.dinge.filter(d => d.x < W);
				this.futter = this.futter.filter(d => d.x < W);
			}
			this._bepflanzen();
			this._melden('groesse', { spalten: this.cols, zeilen: this.rows });
			if (altH && this.pause) this._zeichnen();
		}

		/** Lebenswelt gewechselt: die alten Tiere ziehen aus, Pflanzen und Boden folgen in _umziehen() */
		_weltWechsel() {
			for (const f of this.fische) { f.geht = f.eilig = true; f.beute = f.kunde = null; f.gejagt = 0; }
			// eine Weile darf jedes Becken selbst auffüllen, auch im Verbund
			this._einzug = this.t + 12;
			if (this.pop) { this.pop.u = 1.2; this.pop.v = .65; this.verlauf = []; this._umbau = true; }
			this._melden('welt', { welt: this.o.welt, name: this.welt.name });
		}

		_umziehen(dt) {
			const fertig = this.bepflanzt === this.welt;
			this.bau = kl(this.bau + (fertig ? dt / 4 : -dt / 2), 0, 1);
			if (!fertig && !this.bau) { this._sandboden(); this._bepflanzen(); }
		}

		/** Dünen; versatz verschiebt sie, damit nicht jedes Becken gleich aussieht */
		_sandboden() {
			const v = this.o.versatz * 37, h = this.welt.huegel;
			this.bepflanzt = this.welt;
			this.bodenZ = new Int16Array(this.cols);
			for (let x = 0; x < this.cols; x++) this.bodenZ[x] = this.rows - this.sandH - Math.round(h * (1.1 * Math.sin((x + v) * .061 + 2) + .8 * Math.sin((x + v) * .173)));
		}

		_bodenY(x) { return this.bodenZ[kl(Math.floor(x / this.cw), 0, this.cols - 1)] * this.ch; }

		/*
		 * Jeder Standort hängt an einer festen Spalte und merkt sich seinen Wuchs.
		 * Wird das Fenster schmaler, ruht er nur und ist beim Vergrößern wieder da.
		 */
		_bepflanzen() {
			this.pflanzen = []; this.dekos = [];
			const welt = this.bepflanzt, breite = welt.breite, arten = Object.entries(welt.pflanzen), dekos = Object.values(welt.deko);
			const plaetze = this._beete[welt.id] = this._beete[welt.id] || new Map();
			for (let i = 0; i * breite < this.cols + 4; i++) {
				let p = plaetze.get(i);
				if (!p) {
					const j = i + this.o.versatz * 1000;
					let w = hash(j, 3), nr = 0;
					while (nr < arten.length - 1 && w >= arten[nr][1].haeufig) w -= arten[nr++][1].haeufig;
					const [art, P] = arten[nr], n = Math.round(P.triebe[0] + hash(j, 4) * (P.triebe[1] - P.triebe[0]));
					p = { i: j, los: hash(j, 1), los2: hash(j, 2), art, P, farben: P.varianten ? P.varianten[Math.floor(hash(j, 14) * P.varianten.length)] : P.farben, triebe: [], x: i * breite + 1 + hash(j, 5) * breite / 2, D: dekos[Math.floor(hash(j, 6) * dekos.length)] };
					for (let k = 0; k < n; k++) p.triebe.push({
						dx: (k - (n - 1) / 2) * P.abstand + hash(j * 9 + k, 7) - .5,
						max: P.hoehe[0] + hash(j * 9 + k, 8) * (P.hoehe[1] - P.hoehe[0]),
						g: .45 + hash(j * 9 + k, 9) * .45, b: 0, bv: 0, ph: hash(j * 9 + k, 10) * 6,
						w: 0, alter: hash(j * 9 + k, 11) * 170, leben: 130 + hash(j, 12) * 170
					});
					plaetze.set(i, p);
				}
				const deko = i % 4 === 2 && p.los2 < this.o.deko * welt.dekodicht;
				if (deko) this.dekos.push(p);
				// vor einer Höhle wächst nichts
				if (p.los < this.o.bewuchs * welt.dicht && !(deko && p.D.hoehle)) this.pflanzen.push(p);
			}
			// das Wahrzeichen steht einmal im Becken und braucht Platz um sich
			const D = welt.wahrzeichen;
			this.wrack = null;
			if (D && this.o.deko > .05 && this.cols > 40) {
				const fig = this.cols < D.ab ? D.figKlein : D.fig, x = Math.round(this.cols * (.42 + hash(this.o.versatz, 77) * .24)), halb = fig.b / 2 - 2;
				const frei = p => Math.abs(p.x - x) > halb;
				this.dekos = this.dekos.filter(p => Math.abs(p.x - x) > halb + p.D.fig.b / 2);
				this.pflanzen = this.pflanzen.filter(frei);
				this.wrack = { x, D: Object.assign({}, D, { fig }) };
				this.dekos.push(this.wrack);
			}
		}

		zurueckschneiden() {
			for (const p of this.pflanzen) if (!p.P.koralle) for (const s of p.triebe) s.g = Math.min(s.g, .3);
			return this;
		}

		/* ---------- Fischbestand ---------- */

		_grund(art) {
			const a = FISCHE[art], o = this.o;
			if (a.gast) return 0;
			// wer eine Höhle oder eine Pflanze zum Wohnen braucht, kommt nur, wenn es sie gibt
			if (a.hoehle) return Math.min(a.max, this.dekos.filter(p => p.D.hoehle && p.x < this.cols - 6).length);
			const heime = a.wohnt ? this.pflanzen.filter(p => p.art === a.wohnt && p.x < this.cols).length * 3 : 99;
			return a.raeuber ? (o.raeuber ? 1 : 0) : o.besatz === 0 ? 0 : a.dichte
				? Math.min(heime, kl(Math.round(this.cols * this.rows / 1000 * a.dichte * o.besatz), a.min, Math.round(a.max * Math.max(1, o.besatz)))) : a.min;
		}

		/*
		 * Wie viele Tiere je Art? Alle zusammen dürfen nur einen festen Anteil der
		 * Zeichenfläche belegen. Wird es zu voll, weicht erst, was über dem Grundbesatz
		 * liegt, danach die platzhungrigste Art. Beute und Räuber zählt im Pflegemodus _population().
		 */
		_sollAlle() {
			const o = this.o, soll = {}, grund = {}, platz = a => FISCHE[a].fig.b * FISCHE[a].fig.h, pflege = o.modus === 'pflege';
			let belegt = 0;
			for (const art in this.welt.tiere) {
				const a = FISCHE[art];
				if (a.gast) continue;
				if (pflege && (a.beute || a.raeuber)) continue;
				grund[art] = this._grund(art);
				soll[art] = Math.max(0, grund[art] + (o.extra[art] || 0));
				if (!a.scheibe && !a.raeuber && !a.hoehle) belegt += soll[art] * platz(art);
			}
			const erlaubt = this.cols * this.rows * this.welt.fuelle * (pflege ? .64 : 1);
			while (belegt > erlaubt) {
				let wer = null, w = 0;
				for (const art in soll) {
					const a = FISCHE[art];
					if (!soll[art] || a.scheibe || a.raeuber || a.hoehle) continue;
					const ueber = soll[art] - Math.min(grund[art], a.min * 2);
					const p = ueber > 0 ? 1e4 + ueber * platz(art) : a.schwarm === 1 ? soll[art] : soll[art] * platz(art);
					if (p > w) { w = p; wer = art; }
				}
				if (!wer) break;
				soll[wer]--; belegt -= platz(wer);
				if ((o.extra[wer] || 0) > 0) o.extra[wer]--;
			}
			return soll;
		}

		/** gleicht den Bestand mit der Beckengröße ab: Neue schwimmen herein, Überzählige hinaus */
		_besatz(sofort) {
			const alle = this._sollAlle();
			if (sofort && this.o.modus === 'pflege') this._modusWechsel();
			for (const art in alle) {
				const da = this.fische.filter(f => f.art === art && !f.geht);
				// im Verbund zählt die Summe aller Becken, sonst würden Besucher wieder hinausgeworfen
				const soll = this.verbund && !sofort && !(this.t < this._einzug) ? da.length + this.verbund.ausgleich(art, alle[art] - da.length) : alle[art];
				if (da.length < soll) {
					for (let k = sofort ? soll - da.length : Math.min(3, soll - da.length); k--;) this._neu(art, sofort);
				} else if (da.length > soll) {
					// wer draußen ist oder am längsten da ist, geht zuerst
					da.sort((a, b) => (b.x > this.W) - (a.x > this.W) || a.seit - b.seit);
					for (let k = 0; k < da.length - soll; k++) da[k].geht = true;
				}
			}
			const jetzt = this.fische.filter(f => !f.geht).length;
			if (jetzt !== this._anzahl) { this._anzahl = jetzt; this._melden('bestand', { anzahl: jetzt }); }
		}

		_neu(art, drin, x, y) {
			const a = FISCHE[art], tor = this.verbund ? this.verbund.offen : ZU;
			// Neue kommen möglichst von außen, nicht aus dem Nachbarbecken
			const links = tor.links !== tor.rechts ? tor.rechts : Math.random() < .5;
			const tief = a.band[0] + Math.random() * (a.band[1] - a.band[0]);
			const aussen = Math.max(60, a.fig.b * this.cw * .55 + 20);
			const f = {
				art, a, pal: a.palette(), ph: zf(0, 6),
				x: x ?? (drin ? zf(.08, .92) * this.W : links ? -aussen : this.W + aussen),
				y: y ?? this.oben + tief * (this.unten - this.oben) * .95,
				vx: 0, vy: 0, wT: 0, wx: links ? 1 : -1, wy: 0, dreh: links ? 1 : -1, seite: links ? 1 : -1,
				z: a.klein ? zf(.85, 1.15) : zf(.95, 1.15), hunger: zf(0, .5), angst: 0, vertrauen: .3, fremd: 0, puff: 0, satt: 0, welle: 0,
				eigen: zf(.75, 1.25), seit: this.t, gross: 1
			};
			f.gz = f.z; f.wy = f.y; f.wT = zf(1, 5); f.vx = f.wx * a.tempo * .6;
			if (a.revier) f.heim = { x: zf(.55, .85) * this.W, t: .4 };
			this.fische.push(f);
			this.fische.sort((p, q) => p.z - q.z);
			return f;
		}

		/** Neuankömmling: kommt oben ins Becken, ist erst blass und muss sich eingewöhnen */
		einsetzen(art = Object.keys(this.welt.tiere)[0], x = this.W * zf(.3, .7)) {
			if (!FISCHE[art]) { this._warnen('art', `Fischart "${art}" gibt es nicht`); return null; }
			if (!this.welt.tiere[art]) { this._warnen('welt-' + art, `"${art}" lebt nicht in "${this.welt.name}"`); return null; }
			if (FISCHE[art].gast) return this.gast(art);
			if (FISCHE[art].hoehle) return null;
			const lv = this.o.modus === 'pflege' && (FISCHE[art].beute || FISCHE[art].raeuber);
			if (FISCHE[art].raeuber && !lv) { this.setOptionen({ raeuber: true }); return null; }
			if (!lv) this.o.extra[art] = Math.min(40, (this.o.extra[art] || 0) + 1);
			const f = this._neu(art, true, x, this.oben + 14);
			if (lv) this._zaehlen();
			f.fremd = FISCHE[art].raeuber ? 0 : 1; f.versteck = Math.random(); f.angst = .7; f.vy = 70; f.wy = this.oben + (this.unten - this.oben) * .5;
			this.welle(x, this.oben + 8, .25);
			for (let i = 0; i < 6; i++) this._blase(x + zf(-14, 14), this.oben + zf(10, 40));
			this._melden('eingesetzt', { art });
			this._melden('optionen', { optionen: this.getOptionen() });
			return f;
		}

		/* ---------- Gäste im Hintergrund ---------- */

		/** lässt einen seltenen Gast hinten vorbeiziehen; ohne Angabe irgendeinen dieser Welt */
		gast(art, seite = 0, tief) {
			const alle = Object.keys(this.welt.tiere).filter(k => FISCHE[k].gast);
			if (!art) { let w = Math.random() * alle.reduce((s, k) => s + (FISCHE[k].oft || 1), 0); art = alle.find(k => (w -= FISCHE[k].oft || 1) < 0); }
			if (!alle.includes(art) || this.gaeste.length) return null;
			const a = FISCHE[art], fig = this.cols < a.ab && a.figKlein || a.fig;
			// im Verbund startet er ganz links und zieht durch alle Becken
			const vb = this.verbund;
			if (!seite && vb && vb.links) return null;
			const r = seite || (vb && vb.rechts || Math.random() < .5 ? 1 : -1), halb = fig.b * this.cw / 2;
			const g = { art, a, fig, pal: a.palette(), r, x: r > 0 ? -halb : this.W + halb, tief: tief ?? zf(...a.band), ph: zf(0, 6), da: 1, rastX: a.rast ? zf(.3, .7) * this.W : null, rast: 0 };
			this.gaeste.push(g);
			this._melden('gast', { art, name: a.name });
			return g;
		}

		_gaeste(dt) {
			this._gT = (this._gT ?? zf(50, 140)) - dt;
			if (this._gT < 0) { this._gT = zf(150, 420); this.gast(); }
			for (const g of this.gaeste) {
				const halb = g.fig.b * this.cw / 2;
				const a = g.a;
				if (g.rastX !== null && (g.x - g.rastX) * g.r > 0) { g.rastX = null; g.rast = a.rast; }
				g.rast = Math.max(0, g.rast - dt);
				g.v = (g.v ?? a.tempo) + ((g.rast ? 0 : a.tempo) - (g.v ?? a.tempo)) * Math.min(1, dt * 1.5);
				g.x += g.r * g.v * dt;
				if (a.atem && (g.luft = (g.luft ?? 1) - dt) < 0) {
					const [gx, gy] = this._gastOrt(g), kopf = a.vorn && !a.strahl ? g.fig.b * .36 : 0;
					g.luft = a.atem * zf(.7, 1.3);
					for (let k = a.atem > 1 ? 5 : 1; k--;) this._blase(gx + g.r * kopf * this.cw + zf(-6, 6), gy - g.fig.h * this.ch * .3 + zf(-8, 4), k > 2);
				}
				// andere Welt: er löst sich im Dunst auf
				if (g.a.welt !== this.o.welt) g.da -= dt / 2;
				const nase = g.x + g.r * halb;
				if (!g.weiter && this.verbund && (g.r > 0 ? nase > this.W : nase < 0)) { g.weiter = true; this.verbund.gastWeiter(g); }
				if (g.da <= 0 || (g.r > 0 ? g.x - halb > this.W : g.x + halb < 0)) g.weg = true;
			}
			this.gaeste = this.gaeste.filter(g => !g.weg);
		}

		/** Mitte des Gastes in Pixeln */
		_gastOrt(g) {
			const h = g.fig.h * this.ch, oben = this.oben + this.ch * 1.5;
			return [g.x, oben + Math.max(0, this.unten - oben - h) * g.tief + h / 2 + Math.sin(this.t * .35 + g.ph) * this.ch * .8];
		}

		/** nur der Umriss, durchsichtig, hinter Wasser und Pflanzen; frei zwischen den Zellen, damit er ruhig gleitet */
		_gastMalen(g) {
			const { cw, ch, t, ctx } = this, A = g.a, fig = A.fig2 && g.fig === A.fig && Math.sin(t * (A.schlag || 4) * (g.rast ? .3 : 1) + g.ph) > 0 ? A.fig2 : g.fig;
			const z = g.r > 0 ? fig.rechts : fig.links, farben = g.r > 0 ? fig.fr : fig.fl, weit = A.schlagweite ?? 1.5;
			const [mx, my] = this._gastOrt(g), x0 = mx - fig.b * cw / 2, y0 = my - fig.h * ch / 2;
			this._schrift(1);
			ctx.globalAlpha = kl(g.da, 0, 1);
			for (let x = 0; x < fig.b; x++) {
				const px = x0 + (x + .5) * cw;
				if (px < -cw || px > this.W + cw) continue;
				// der Rumpf bleibt ruhig, nur zum Schwanz hin schlägt er weich auf und ab
				const hinten = Math.max(0, (g.r > 0 ? 1 - (x + .5) / fig.b : (x + .5) / fig.b) - .4) / .6, hub = Math.sin(t * 1.1 + g.ph - hinten * .8) * ch * weit * hinten * hinten;
				for (let y = 0; y < fig.h; y++) if (z[y][x] !== ' ') { const py = y0 + (y + .5) * ch + hub; const k = farben[y][x]; this._glyph(z[y][x], px, py, g.pal[k] || g.pal.a, this._lichtBei(px, py), A.glueht && A.glueht.includes(k) ? .9 : .3); }
			}
			ctx.globalAlpha = 1;
		}

		/* ---------- Eingriffe ---------- */

		fuettern(x = this.W * zf(.2, .8), y = this.oben, menge = 5) {
			for (let i = 0; i < menge && this.futter.length < 90; i++)
				this.futter.push({ x: x + zf(-16, 16), y: Math.max(this.oben, y + zf(-6, 6)), ph: zf(0, 6), v: zf(16, 30), alt: 0, c: '*.,o'[Math.floor(zf(0, 4))] });
			return this;
		}

		/** Druckwelle; staerke 0–1. Fische erschrecken, sobald die Front sie erreicht. */
		welle(x, y, staerke = 1) {
			this.wellen.push({ x, y, r: 6, s: staerke, nr: ++this._wellenNr });
			if (this.wellen.length > 6) this.wellen.shift();
			return this;
		}
		klopfen(x = this.W / 2, y = this.H / 2) {
			this.welle(x, y, 1);
			this._symbol(x, y - 12, 'TOCK!', [255, 235, 190], 1);
			this._melden('geklopft', { x, y });
			return this;
		}

		einwerfen(koerper = this.o.koerper, x = this.W / 2, y = this.oben) {
			const a = FREMDKOERPER[koerper];
			if (!a) return null;
			const d = { typ: koerper, a, x, y: Math.max(this.oben, y), vx: 0, vy: 0, alt: 0, ph: zf(0, 6), ruht: false };
			if (this.dinge.length >= 8) this.dinge.shift();
			this.dinge.push(d);
			this.welle(x, d.y, koerper === 'stein' ? .55 : .3);
			this._melden('eingeworfen', { koerper });
			return d;
		}

		/** nimmt den Fisch oder Gegenstand am Punkt heraus */
		kescher(x, y) {
			const d = this.dinge.findIndex(d => Math.abs(d.x - x) < 34 && Math.abs(d.y - y) < 30);
			if (d >= 0) { this.dinge.splice(d, 1); this._symbol(x, y, '\\_/', [255, 255, 255], 1); return true; }
			const f = this._fischBei(x, y, 34);
			if (!f) {
				// dahinter vielleicht ein Gast wie der Wal
				const g = this.gaeste.findIndex(g => { const [cx, cy] = this._gastOrt(g); return ((x - cx) / (g.fig.b * this.cw / 2)) ** 2 + ((y - cy) / (g.fig.h * this.ch / 2 + 10)) ** 2 < 1; });
				if (g < 0) return false;
				const { art } = this.gaeste.splice(g, 1)[0];
				this._symbol(x, y, '\\____/', [255, 255, 255], 1);
				this.welle(x, y, .6);
				this._melden('gefangen', { art });
				return true;
			}
			this.fische.splice(this.fische.indexOf(f), 1);
			if (this.o.modus === 'pflege' && (f.a.beute || f.a.raeuber)) this._zaehlen();
			else if (f.a.raeuber) this.setOptionen({ raeuber: false });
			else if (!f.geht) this.o.extra[f.art] = (this.o.extra[f.art] || 0) - 1;
			this._symbol(x, y, '\\_/', [255, 255, 255], 1);
			this.welle(x, y, .35);
			this._melden('gefangen', { art: f.art });
			this._melden('optionen', { optionen: this.getOptionen() });
			return true;
		}

		_fischBei(x, y, r) {
			let best = null, bd = 1e9;
			for (const f of this.fische) {
				const hb = f.a.fig.b * this.cw * f.z / 2, hh = f.a.fig.h * this.ch * f.z / 2;
				const d = Math.hypot(Math.max(0, Math.abs(f.x - x) - hb), Math.max(0, Math.abs(f.y - y) - hh));
				if (d < r && d < bd) { bd = d; best = f; }
			}
			return best;
		}
		_blase(x, y, klein) { if (this.blasen.length < 160) this.blasen.push({ x, y, v: zf(34, 66), ph: zf(0, 6), c: klein ? '.' : 'o.oO'[Math.floor(zf(0, 4))] }); }
		_symbol(x, y, text, farbe, dauer = 1.6) { if (this.zeichen.length < 40) this.zeichen.push({ x, y, text, farbe, t: 0, dauer }); }

		/* ---------- Zeiger ---------- */

		_zeigerAn() {
			const c = this.canvas, z = this.zeiger;
			const ort = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
			const lampe = (x, y) => this.o.lampe && y < this.ch * 2.4 && Math.abs(x - this.o.lampeX * this.W) < this.cw * 8;
			const runter = e => {
				if (e.button) return;
				const [x, y] = ort(e);
				Object.assign(z, { x, y, da: true, gedrueckt: true, tempo: 0, ruhe: 0 });
				try { c.setPointerCapture(e.pointerId); } catch (_) { /* Zeiger schon weg */ }
				if (lampe(x, y)) { this._zieht = true; return; }
				this._werkzeug(x, y);
			};
			const bewegt = e => {
				const [x, y] = ort(e), dt = Math.max(8, e.timeStamp - (z.zeit || 0));
				z.tempo = z.tempo * .6 + .4 * Math.hypot(x - z.x, y - z.y) / dt * 1000;
				if (z.tempo > 160) z.ruhe = 0;
				if (z.gedrueckt && !this._zieht && this.o.werkzeug === 'putzen') this._wischen(z.x, z.y, x, y);
				z.x = x; z.y = y; z.zeit = e.timeStamp; z.da = true;
				if (this._zieht) this.setOptionen({ lampeX: x / this.W });
				c.style.cursor = this._zieht || lampe(x, y) ? 'ew-resize' : e.pointerType === 'mouse' ? 'none' : '';
			};
			const hoch = e => {
				z.gedrueckt = false; this._zieht = false;
				if (e.pointerType !== 'mouse') z.da = false;
			};
			const weg = () => { if (!z.gedrueckt) z.da = false; };
			this._lauscher = [[c, 'pointerdown', runter], [c, 'pointermove', bewegt], [c, 'pointerup', hoch], [c, 'pointercancel', hoch], [c, 'pointerleave', weg]];
			for (const [ziel, n, f] of this._lauscher) ziel.addEventListener(n, f);
		}

		_werkzeug(x, y) {
			switch (this.o.werkzeug) {
				case 'fuettern': this.fuettern(x, y); break;
				case 'klopfen': this.klopfen(x, y); break;
				case 'einwerfen': this.einwerfen(this.o.koerper, x, y); break;
				case 'kescher': this.kescher(x, y); break;
				case 'putzen': this._wischen(x, y, x, y); break;
			}
		}

		/** führt das aktuelle Werkzeug am Zeiger aus (z. B. per Leertaste) */
		ausfuehren() {
			const z = this.zeiger;
			this._werkzeug(z.da ? z.x : this.W / 2, z.da ? z.y : this.H * .4);
		}

		_streicheln(dt) {
			const z = this.zeiger;
			if (!z.da || this.o.werkzeug !== 'streicheln' || z.tempo > 420) return;
			const f = this._fischBei(z.x, z.y, 12);
			if (!f || f.angst > .75) return;
			f.vertrauen = Math.min(1, f.vertrauen + dt * .3);
			f.angst = Math.max(0, f.angst - dt);
			f.gestreichelt = .4;
			f.herz = (f.herz || 0) - dt;
			if (f.herz <= 0) {
				f.herz = 1.1;
				if (this.o.gefuehle) this._symbol(f.x, f.y - this.ch * (f.a.fig.h / 2 + .4), '<3', [255, 120, 150]);
				this._melden('gestreichelt', { art: f.art, vertrauen: f.vertrauen });
			}
		}

		/* ---------- Tag, Nacht, Licht ---------- */

		_zeit(dt) {
			const o = this.o;
			if (o.tagmodus === 'uhr') { const d = new Date(); o.stunde = d.getHours() + d.getMinutes() / 60; }
			else if (o.tagmodus === 'zyklus') o.stunde = (o.stunde + dt * 24 / 120) % 24;
			const ziel = sanft(5.5, 9, o.stunde) * (1 - sanft(17.5, 21, o.stunde));
			this.tag = this.tag === undefined ? ziel : this.tag + (ziel - this.tag) * Math.min(1, dt * 2.5);
			this.lampeAn = this.lampeAn === undefined ? +o.lampe : this.lampeAn + (+o.lampe - this.lampeAn) * Math.min(1, dt * 7);
			// plötzliches Licht in der Nacht erschreckt
			if (o.lampe && this._warLampe === false && this.tag < .3) for (const f of this.fische) if (!f.a.qualle) f.angst = Math.max(f.angst, .7 * f.a.scheu * o.scheu);
			this._warLampe = o.lampe;
			this._wasser(dt);
			this.sonne = this.tag * this.tiefe;
			this.dunkel = 1 - Math.max(this.sonne, this.lampeAn * Math.min(1, o.lampeHell) * .75);
		}

		/** aktuelle Wasserfarben; ein Wechsel wird weich überblendet */
		_wasser(dt) {
			const z = WASSER[this.o.wasser], q = this.pal ? 1 - Math.exp(-dt * 1.1) : 1;
			if (!this.pal) this.pal = { oben: [...z.oben], unten: [...z.unten], sand: [...z.sand], mono: 0 };
			for (const k of ['oben', 'unten', 'sand']) for (let i = 0; i < 3; i++) this.pal[k][i] += (z[k][i] - this.pal[k][i]) * q;
			this.truebe = this.truebe === undefined ? this.welt.truebe : this.truebe + (this.welt.truebe - this.truebe) * q;
			this.tiefe = this.tiefe === undefined ? this.welt.sonne : this.tiefe + (this.welt.sonne - this.tiefe) * q;
			this.pal.mono += ((z.mono ? 1 : 0) - this.pal.mono) * q;
			if (this.pal.mono < .004) this.pal.mono = 0;
		}

		_licht() {
			const { cols, rows, L, strahl, o, sonne: tag, t, cw, ch, dach } = this;
			const daemmer = 4 * tag * (1 - tag), lp = this.lampeAn * o.lampeHell, lf = hexRgb(o.lampeFarbe).map(v => v / 255);
			const lx = o.lampeX * this.W, tr = o.truebung * this.truebe, str = .3 + o.stroemung;
			const tr0 = 1, tg0 = 1 - daemmer * .22, tb0 = 1 - daemmer * .45;
			// in der Tiefsee bleibt ein schwacher blauer Schimmer
			const g0 = 1 - this.tiefe;
			let i = 0, j = 0;
			for (let y = 0; y < rows; y++) {
				const tief = kl((y * ch - this.oben) / (this.unten - this.oben), 0, 1.15);
				const dk = Math.exp(-tief * (.35 + tr * 1.5)), lk = Math.exp(-tief * (.2 + tr * .9));
				const ly = y * ch + 34, br = 1 / (ly * o.lampeBreite + 40);
				for (let x = 0; x < cols; x++, i++, j += 3) {
					const u = x * .115 * cw / 8 + y * .075;
					const s = Math.sin(u + t * .21 * str) + Math.sin(u * 1.73 - t * .17 * str + 1.3) + Math.sin(u * .47 + t * .11 + 4);
					const w = s > .1 ? (s - .1) * .34 : 0, st = w * w;
					const q = Math.abs(x * cw - lx) * br;
					let kegel = 0;
					if (q < 1) { kegel = 1 - q * q; kegel *= kegel; }
					const schatten = y > dach[x] ? .62 : 1;
					const d = tag * dk * (.7 + st * 1.4) * schatten;
					const la = lp * lk * kegel * (1 + st * .9) * schatten;
					L[j] = .055 + .02 * g0 + .02 * tag + d * tr0 + la * lf[0];
					L[j + 1] = .075 + .045 * g0 + .03 * tag + d * tg0 + la * lf[1];
					L[j + 2] = .14 + .09 * g0 + .02 * tag + d * tb0 + la * lf[2];
					strahl[i] = st * (tag * dk * 1.1 + lp * lk * kegel) * schatten + kegel * lp * lk * .13;
				}
			}
			// Leuchtende Tiere, nachts schimmernde Korallen, Druckwellen
			if (this.dunkel > .3) for (const p of this.pflanzen) if (p.P.glut) this._punktlicht(p.x * cw, this._bodenY(p.x * cw) - ch * 2.5, 62, p.farben[1], (this.dunkel - .3) * p.P.glut * this.bau);
			for (const f of this.fische) {
				if (f.a.leuchtet) this._punktlicht(f.x, f.y, 95, f.a.leuchtet, (.1 + this.dunkel * .75) * (f.klar ?? 1));
				if (f.a.laterne) { const [x, y, r, farbe] = f.a.laterne, g = f.a.fig; this._punktlicht(f.x + f.dreh * (x + .5 - g.b / 2) * cw * f.z, f.y + (y - (g.h - 1) / 2) * ch * f.z, r, farbe, (.5 + this.dunkel * .7) * (.8 + .2 * Math.sin(t * 2.3 + f.ph * .1)) * Math.max(0, f.klar ?? 1)); }
			}
			for (const g of this.gaeste) if (g.a.strahl) this._scheinwerfer(g);
			for (const w of this.wellen) this._ring(w);
		}

		_punktlicht(px, py, r, farbe, kraft) {
			const { cw, ch, cols, rows, L } = this;
			for (let y = Math.max(0, Math.floor((py - r) / ch)); y < Math.min(rows, (py + r) / ch); y++)
				for (let x = Math.max(0, Math.floor((px - r) / cw)); x < Math.min(cols, (px + r) / cw); x++) {
					const q = 1 - ((x * cw - px) ** 2 + (y * ch - py) ** 2) / (r * r);
					if (q <= 0) continue;
					const j = (y * cols + x) * 3, k = q * q * kraft / 255;
					L[j] += farbe[0] * k; L[j + 1] += farbe[1] * k; L[j + 2] += farbe[2] * k;
				}
		}

		/** Lichtkegel vor einem Gast, schwenkt langsam */
		_scheinwerfer(g) {
			const { cw, ch, cols, rows, L, strahl } = this, [sx, sy, weit, kraft] = g.a.strahl, [gx, gy] = this._gastOrt(g);
			const px = gx + g.r * (sx + .5 - g.fig.b / 2) * cw, py = gy + (sy + .5 - g.fig.h / 2) * ch, w = .34 + Math.sin(this.t * .45 + g.ph) * .24, k = kraft * this.dunkel * g.da;
			if (k < .03) return;
			const cx = Math.cos(w) * g.r, cy = Math.sin(w), x0 = g.r > 0 ? px : px - weit, x1 = g.r > 0 ? px + weit : px;
			for (let y = Math.max(0, Math.floor((py - weit * .5) / ch)); y < Math.min(rows, (py + weit * .75) / ch); y++)
				for (let x = Math.max(0, Math.floor(x0 / cw)); x < Math.min(cols, x1 / cw); x++) {
					const dx = x * cw - px, dy = y * ch - py, vor = dx * cx + dy * cy;
					if (vor <= 0 || vor > weit) continue;
					const q = Math.abs(dx * cy - dy * cx) / (vor * .34 + 9);
					if (q >= 1) continue;
					const i = y * cols + x, h = (1 - q * q) * (1 - vor / weit) * k;
					L[i * 3] += h * .95; L[i * 3 + 1] += h; L[i * 3 + 2] += h * .92; strahl[i] += h * .22;
				}
		}

		_ring(w) {
			const { cw, ch, cols, rows, L, strahl } = this, a = w.r + 26, k = w.s * Math.max(0, 1 - w.r / (260 + 420 * w.s));
			for (let y = Math.max(0, Math.floor((w.y - a) / ch)); y < Math.min(rows, (w.y + a) / ch); y++)
				for (let x = Math.max(0, Math.floor((w.x - a) / cw)); x < Math.min(cols, (w.x + a) / cw); x++) {
					const q = 1 - Math.abs(Math.hypot(x * cw - w.x, y * ch - w.y) - w.r) / 24;
					if (q <= 0) continue;
					const i = y * cols + x, h = q * k;
					strahl[i] += h * .9; L[i * 3] += h * .5; L[i * 3 + 1] += h * .6; L[i * 3 + 2] += h * .6;
				}
		}

		_lichtBei(x, y) {
			const j = (kl(Math.floor(y / this.ch), 0, this.rows - 1) * this.cols + kl(Math.floor(x / this.cw), 0, this.cols - 1)) * 3;
			return [this.L[j], this.L[j + 1], this.L[j + 2]];
		}

		/* ---------- Simulation ---------- */

		_schritt(dt) {
			const o = this.o;
			this.t += dt;
			this.zeiger.ruhe += dt; this.zeiger.tempo *= Math.exp(-dt * 5);
			this._bT = (this._bT || 0) - dt;
			if (this._bT < 0) { this._bT = .7; this._besatz(); }
			this._streicheln(dt);
			if (this.zeiger.gedrueckt && !this._zieht && o.werkzeug === 'fuettern' && Math.random() < dt * 9) this.fuettern(this.zeiger.x, this.zeiger.y, 1);

			for (const w of this.wellen) w.r += dt * 620;
			this.wellen = this.wellen.filter(w => w.r < 260 + 420 * w.s);

			this._umziehen(dt);
			this._gaeste(dt);
			const pflege = o.modus === 'pflege';
			if (pflege) this._population(dt);
			this._algen(dt);
			for (const f of this.fische) f.zuschauer = 0;
			for (const f of this.fische) f.tot ? this._treiben(f, dt) : f.a.scheibe ? this._scheibentier(f, dt) : f.a.hoehle ? this._hoehlentier(f, dt) : this._fisch(f, dt);
			// was nicht schwimmen kann, verblasst beim Wechsel der Welt; Quallen auch sonst
			for (const f of this.fische) if (f.geht && !f.tot && (f.a.qualle || f.eilig && (f.a.scheibe || f.a.boden || f.a.wohnt))) { f.klar = (f.klar ?? 1) - dt / 1.8; if (f.klar <= 0) f.weg = true; }
			this.fische = this.fische.filter(f => { const r = Math.max(70, f.a.fig.b * this.cw * .5 + 15); return !f.weg && !(f.geht && (f.x < -r || f.x > this.W + r)); });

			// Futter
			for (const p of this.futter) {
				const b = this._bodenY(p.x) - 4;
				p.alt += dt;
				if (p.y < b) { p.y += p.v * dt * (p.alt < 1.5 ? .25 : 1); p.x += Math.sin(this.t * 1.7 + p.ph) * 9 * dt + o.stroemung * 5 * dt; } else p.y = b;
			}
			// liegengebliebenes Futter düngt die Algen
			this.futter = this.futter.filter(p => { if (!p.weg && p.alt >= 75) this.naehr = Math.min(2, this.naehr + .08); return !p.weg && p.alt < 75; });

			// Blasen
			if (Math.random() < dt * o.blasen * 9) {
				const st = Math.floor(this.t / 7) % 2 ? .78 : .74;
				this._blase(this.W * st + zf(-3, 3), this._bodenY(this.W * st));
			}
			// Schwarze Raucher
			if (this.bau > .9) for (const p of this.dekos) if (p.D.rauch && Math.random() < dt * 5 && this.blasen.length < 150)
				this.blasen.push({ x: Math.round(p.x) * this.cw + zf(-5, 5), y: this._bodenY(p.x * this.cw) - (p.D.fig.h - 1) * this.ch, v: zf(22, 36), ph: zf(0, 6), c: '%@#&'[Math.random() * 4 | 0], f: [150, 135, 160], alt: 0, dauer: zf(4, 8) });
			for (const b of this.blasen) if (b.dauer) { b.alt += dt; b.x += (o.stroemung * 14 + 3) * dt; }
			this.blasen = this.blasen.filter(b => !b.dauer || b.alt < b.dauer);
			this._schnee(dt);
			for (const b of this.blasen) { b.y -= b.v * dt; b.x += Math.sin(this.t * 3 + b.ph) * 14 * dt; }
			this.blasen = this.blasen.filter(b => b.y > this.oben + 4);

			for (const s of this.zeichen) { s.t += dt; s.y -= 16 * dt; }
			this.zeichen = this.zeichen.filter(s => s.t < s.dauer);

			this._dinge(dt);

			// Pflanzen: Wuchs nach Licht, Feder für Berührungen
			for (const p of this.pflanzen) {
				const hell = this.welt.sonne < .5 ? .7 : this._lichtBei(p.x * this.cw, this.unten - this.ch * 2)[1];
				for (const s of p.triebe) {
					this._wuchs(p, s, hell, dt, pflege);
					s.bv += (-s.b * 14 - s.bv * 2.6) * dt;
					s.b = kl(s.b + s.bv * dt, -5, 5);
				}
				for (const w of this.wellen) {
					const dx = p.x * this.cw - w.x;
					if (Math.abs(Math.hypot(dx, this.unten * .8 - w.y) - w.r) < 26) for (const s of p.triebe) s.bv += Math.sign(dx) * w.s * 70 * dt;
				}
			}
		}

		/** Meeresschnee: Flocken rieseln durchs ganze Becken */
		_schnee(dt) {
			const soll = this.welt.schnee ? Math.round(this.W * this.H / 16000 * this.welt.schnee) : 0;
			this.flocken = this.flocken || [];
			while (this.flocken.length < soll) this.flocken.push({ x: zf(0, this.W), y: this.welt === this.bepflanzt ? zf(0, this.unten) : zf(-this.H, 0), v: zf(5, 13), ph: zf(0, 6), c: ".,'`"[Math.random() * 4 | 0] });
			for (const s of this.flocken) {
				s.y += s.v * dt; s.x += (Math.sin(this.t * .5 + s.ph) * 5 + this.o.stroemung * 6) * dt;
				if (s.x > this.W) s.x = 0;
				if (s.y > this.unten) { if (soll) { s.y = -5; s.x = zf(0, this.W); } else s.weg = true; }
				if (!soll) s.y += 60 * dt;
			}
			if (!soll || this.flocken.length > soll) this.flocken = this.flocken.filter((s, i) => !s.weg && (!soll || i < soll));
		}

		/** Wuchs eines Triebs: im Pflegemodus altert und welkt er, sonst wird er ab und zu gestutzt */
		_wuchs(p, s, hell, dt, pflege) {
			const o = this.o, plus = dt * .0016 * o.wachstum * Math.min(1.2, hell * 1.6);
			if (pflege) {
				const lt = dt * o.lebenstempo, koralle = p.P.koralle;
				s.schnitt = 0;
				s.alter += lt * (hell < .16 ? 1.8 : 1);
				if (s.alter < s.leben) { s.w = Math.max(0, s.w - lt * .03); s.g = Math.min(1, s.g + plus * 5 * o.lebenstempo * (1 - this.algenAnteil * .6)); return; }
				s.w = Math.min(1, s.w + lt / 45);
				// Korallen bleichen aus, bröckeln langsamer und werfen kein Laub ab
				s.g -= lt * (koralle ? .007 : .011) * s.w;
				if (!koralle && Math.random() < lt * .05 * s.w) this._symbol(p.x * this.cw + zf(-10, 10), this.unten - s.g * s.max * (this.unten - this.oben) * Math.random(), ',', [150, 115, 60], 2);
				if (s.g < .06) { s.g = .05; s.w = 0; s.alter = 0; s.leben = zf(130, 300); }
				return;
			}
			s.w = Math.max(0, s.w - dt * .1);
			if (s.schnitt) {
				s.g -= dt * .14;
				if (Math.random() < dt * 5) this._symbol(p.x * this.cw + zf(-12, 12), this.unten - s.g * s.max * (this.unten - this.oben), "'", [120, 230, 120], 1.4);
				if (s.g <= s.schnitt) { s.schnitt = 0; s.alter = 0; s.leben = zf(130, 300); }
				return;
			}
			s.g = Math.min(1, s.g + plus * .5);
			if (s.g > .97 && !p.P.koralle) { s.alter += dt; if (s.alter > s.leben) for (const k of p.triebe) k.schnitt = zf(.35, .55); }
		}

		/* ---------- Pflegemodus: Räuber und Beute ---------- */

		_modusWechsel() {
			const pflege = this.o.modus === 'pflege';
			this.verlauf = []; this._vT = 0; this._umbau = true;
			for (const f of this.fische) { f.beute = null; f.gejagt = 0; }
			if (pflege) {
				this.pop = { u: 1.35, v: .65 };
				this._masse();
				if (!this.fische.some(f => f.a.beute)) for (let k = Math.round(this.pop.u * this.pop.xs); k--;) this._neu(this._beuteart(), true);
				const da = this.fische.filter(f => f.a.beute && !f.geht).length;
				this.pop.u = kl(da / this.pop.xs, .6, 1.7);
			} else this.pop = null;
			this._melden('modus', { modus: this.o.modus });
		}

		/** zufällige Beuteart dieser Welt nach ihrem Anteil */
		_beuteart() {
			const l = Object.keys(this.welt.tiere).filter(k => FISCHE[k].beute);
			let w = Math.random() * l.reduce((s, k) => s + FISCHE[k].beute, 0);
			return l.find(k => (w -= FISCHE[k].beute) < 0) || l[0];
		}
		_raeuberart() { return Object.keys(this.welt.tiere).find(k => FISCHE[k].raeuber); }

		/** Gleichgewicht für diese Beckengröße: xs Beutefische, ys Räuber */
		_masse() {
			let xs = 0;
			for (const art in this.welt.tiere) if (FISCHE[art].beute) xs += this._grund(art);
			this.pop.xs = Math.max(5, xs * .85);
			this.pop.ys = kl(this.cols * this.rows / 4500, 1.2, 3);
		}
		/** nach einem Eingriff von außen die Rechnung an die echten Tiere anpassen */
		_zaehlen() {
			const z = r => this.fische.filter(f => !f.geht && !f.tot && (r ? f.a.raeuber : f.a.beute)).length;
			this.pop.u = kl(z(0) / this.pop.xs, .12, 2.6);
			this.pop.v = kl(z(1) / this.pop.ys, .12, 2.6);
		}

		/*
		 * Lotka–Volterra, auf das Gleichgewicht normiert (u = Beute/xs, v = Räuber/ys):
		 *   u' = a·u·(1 − v)      v' = c·v·(u − 1)
		 * Gerechnet wird mit den Logarithmen, so bleiben die Zyklen auf Dauer stabil.
		 * Die sichtbaren Fische folgen den Zahlen: Geburt, Jagd, Verhungern.
		 */
		_population(dt) {
			const o = this.o, p = this.pop, lt = dt * o.lebenstempo;
			p.u = kl(p.u * Math.exp(.034 * o.vermehrung * (1 - p.v) * lt), .12, 2.6);
			p.v = kl(p.v * Math.exp(.024 * o.raeuberhunger * (p.u - 1) * lt), .12, 2.6);
			this._vT -= lt;
			if (this._vT <= 0) {
				this._vT = 3;
				this.verlauf.push([p.u * p.xs, p.v * p.ys]);
				if (this.verlauf.length > 160) this.verlauf.shift();
				this._melden('verlauf', { beute: p.u * p.xs, raeuber: p.v * p.ys });
			}
			this._pT = (this._pT || 0) - dt;
			if (this._pT > 0) return;
			this._pT = .7 / Math.max(1, o.lebenstempo);
			if (this._umbau) this._masse();
			const lebt = this.fische.filter(f => !f.geht && !f.tot), beute = lebt.filter(f => f.a.beute), raeuber = lebt.filter(f => f.a.raeuber);
			let d = Math.round(p.u * p.xs) - beute.length;
			if (this._umbau) {
				// Fenster oder Modus geändert: Ausgleich über den Beckenrand statt über die Jagd
				for (; d < 0; d++) beute.pop().geht = true;
				for (; d > 0; d--) this._neu(this._beuteart(), false);
				this._umbau = false;
			} else if (d > 0) {
				// feste Mischung, damit keine Beuteart ganz verschwindet; fehlt sie, wandert sie zu
				const art = this._beuteart(), eltern = beute.filter(f => f.art === art && f.gross >= 1 && f.angst < .3);
				const m = eltern[Math.random() * eltern.length | 0];
				if (m) {
					const f = this._neu(m.art, true, m.x, m.y + 8);
					f.gross = 0; f.pal = Math.random() < .1 ? f.pal : m.pal;
					if (o.gefuehle) this._symbol(m.x, m.y - 14, '+', [150, 255, 190], 1.2);
					this._melden('geboren', { art: m.art });
				} else if (beute.filter(f => f.art === art).length < 2) this._neu(art, false);
			} else if (d < 0) {
				const frei = raeuber.find(r => !r.beute);
				let gejagt = beute.filter(f => f.gejagt).length;
				if (frei && gejagt < -d) {
					const ziel = beute.filter(f => !f.gejagt).sort((a, b) => Math.hypot(a.x - frei.x, a.y - frei.y) - Math.hypot(b.x - frei.x, b.y - frei.y))[0];
					if (ziel) { frei.beute = ziel; frei.jz = 0; ziel.gejagt = 1; }
				}
			}
			const r = Math.round(p.v * p.ys) - raeuber.length;
			if (r > 0) this._neu(this._raeuberart(), false);
			else if (r < 0) {
				const f = raeuber.find(f => !f.beute) || raeuber[0];
				if (f.beute) f.beute.gejagt = 0;
				f.geht = true; f.tot = .01; f.beute = null;
				this._melden('gestorben', { art: f.art });
			}
		}

		/** verhungerter Räuber treibt nach oben und verblasst */
		_treiben(f, dt) {
			f.tot += dt; f.angst = 0;
			f.y = Math.max(this.oben + 20, f.y - 16 * dt); f.x += Math.sin(this.t + f.ph) * 6 * dt; f.vx = f.vy = 0;
			if (f.tot > 14) f.weg = true;
		}

		/* ---------- Algen und Putztiere ---------- */

		_algen(dt) {
			this._aT = (this._aT || 0) + dt;
			if (this._aT < .5) return;
			const o = this.o, h = this._aT, { cols, rows, alge, saat, L } = this, oz = Math.ceil(this.oben / this.ch);
			this._aT = 0;
			this.naehr = Math.max(0, this.naehr - h * .01);
			const waechst = o.modus === 'pflege' && o.algen > 0;
			if (!waechst && !this.algenAnteil) return;
			const r = .03 * o.algen * o.lebenstempo * (1 + this.naehr) * h, weg = Math.exp(-h * .06);
			let summe = 0;
			for (let y = oz; y < rows - 1; y++) for (let x = 1, i = y * cols + 1; x < cols - 1; x++, i++) {
				let a = alge[i];
				if (waechst) {
					const n = (alge[i - 1] + alge[i + 1] + alge[i - cols] + alge[i + cols]) * .25;
					a += r * Math.min(1, .12 + L[i * 3 + 1] * 1.3) * (saat[i] * .5 + n + a * .4) * (1 - a);
				} else a *= weg;
				alge[i] = a < .0004 ? 0 : a > 1 ? 1 : a;
				if (a > .15) summe++;
			}
			const vorher = this.algenAnteil;
			this.algenAnteil = summe / (cols * (rows - oz)) || (waechst ? 1e-6 : summe ? 1e-6 : 0);
			if (Math.abs(vorher - this.algenAnteil) > .002) this._melden('algen', { anteil: this.algenAnteil });
			if (!waechst && !summe) { alge.fill(0); this.algenAnteil = 0; }
		}

		/** kratzt Algen in einem Rechteck (Mitte und halbe Größe in px) ab, liefert die Menge */
		_kratzen(px, py, hb, hh, kraft) {
			const { cw, ch, cols, rows, alge } = this;
			let m = 0;
			for (let y = Math.max(0, Math.round((py - hh) / ch)); y <= Math.min(rows - 1, (py + hh) / ch); y++)
				for (let x = Math.max(0, Math.round((px - hb) / cw)); x <= Math.min(cols - 1, (px + hb) / cw); x++) {
					const i = y * cols + x, w = alge[i] * kraft;
					alge[i] -= w; m += w;
				}
			return m;
		}

		_algeBei(x, y) { return this.alge[kl(Math.round(y / this.ch), 0, this.rows - 1) * this.cols + kl(Math.round(x / this.cw), 0, this.cols - 1)]; }

		/** Scheibenputzer: wischt die ganze Strecke zwischen zwei Zeigerpunkten */
		_wischen(x0, y0, x1, y1) {
			const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 14) + 1;
			let m = 0;
			for (let k = 0; k <= n; k++) m += this._kratzen(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, this.cw * 5, this.ch * 1.3, .93);
			for (let k = Math.min(3, m / 2 | 0); k--;) this._symbol(x1 + zf(-30, 30), y1 + zf(0, 20), "%,'"[k], [120, 170, 70], zf(.5, 1.1));
			const vorher = this.algenAnteil;
			if (m > .5) {
				let s = 0; for (const a of this.alge) if (a > .15) s++;
				this.algenAnteil = s / this.alge.length || 1e-6;
				this._dreck = Math.max(this._dreck || 0, vorher);
				if (this._dreck > .04 && this.algenAnteil < .008) { this._dreck = 0; this._symbol(x1, y1 - 30, '* blitzblank *', [200, 255, 240], 2.4); this._melden('blitzblank'); }
				this._melden('algen', { anteil: this.algenAnteil });
			}
		}
		scheibePutzen() { this.alge.fill(0); this.algenAnteil = 1e-6; this._melden('algen', { anteil: 0 }); return this; }

		/** Schnecken und Antennenwels: suchen Algen auf der Scheibe und weiden sie ab */
		_scheibentier(f, dt) {
			const a = f.a, o = this.o, hb = a.fig.b * this.cw * f.z / 2, hh = a.fig.h * this.ch * f.z / 2, wels = !!a.huscht;
			f.angst = Math.max(0, f.angst - dt * .22);
			f.gestreichelt = Math.max(0, (f.gestreichelt || 0) - dt);
			f.fremd = 0;
			f.puff = a.puff && f.angst > .3 ? 1 : 0;
			for (const w of this.wellen) {
				if (f.welle >= w.nr || w.r < Math.hypot(f.x - w.x, f.y - w.y)) continue;
				f.welle = w.nr;
				const k = w.s * Math.max(0, 1 - w.r / (260 + 420 * w.s)) * o.scheu;
				if (k > .12) { f.angst = Math.min(1, f.angst + k * 1.4); if (wels) { f.wT = 3; f.wx = f.x + (f.x > w.x ? 1 : -1) * zf(120, 260); f.wy = f.y + zf(-160, 160); f.rast = 0; } }
			}
			f.wT -= dt;
			const dx = f.wx - f.x, dy = f.wy - f.y, d = Math.hypot(dx, dy);
			if (f.ziel === undefined || f.wT < 0 || d < 5 && !f.rast) {
				if (f.ziel !== undefined && d < 5 && !f.rast && f.wT > 0) { f.rast = 1; f.wT = wels ? (this.algenAnteil > .01 ? zf(.8, 2) : zf(3, 8)) : zf(2, 6); }
				else {
					// einige Stellen ansehen, die mit den meisten Algen gewinnt; Kurzes zuerst
					let best = -1e9;
					const weit = wels ? 420 : 130;
					for (let k = 0; k < 16; k++) {
						// nur Ziele innerhalb der Scheibe würfeln, sonst zieht es die Tiere in die Ecken
						const l = hb + 6, r = this.W - hb - 6, o1 = this.oben + hh + 6, u = this.H - hh - 4;
						const x = zf(Math.max(l, Math.min(r, f.x) - weit), Math.min(r, Math.max(l, f.x) + weit)), y = zf(Math.max(o1, f.y - weit * .7), Math.min(u, f.y + weit * .7));
						const i = kl(Math.round(y / this.ch), 0, this.rows - 1) * this.cols + kl(Math.round(x / this.cw), 0, this.cols - 1);
						const w = this.alge[i] * 4 - Math.hypot(x - f.x, y - f.y) / weit * (this.algenAnteil > .01 ? .5 : 0) + Math.random() * .4;
						if (w > best) { best = w; f.wx = x; f.wy = y; }
					}
					f.ziel = 1; f.rast = 0; f.wT = wels ? zf(5, 12) : zf(14, 30);
				}
			}
			if (f.geht) { f.wx = f.x > this.W / 2 ? this.W + 90 : -90; f.wy = f.y; f.rast = 0; f.wT = 9; }
			f.x = f.geht ? f.x : Math.min(f.x, this.W + 20);
			// der Wels huscht in Schüben, Schnecken kriechen gleichmäßig
			// Findet der Wels Algen, weidet er ruhig und stetig
			const mund = (f.ab ? 1 : -1) * this.ch * 1.4, frisst = wels && f.angst < .2 && this.algenAnteil > .01 && this._algeBei(f.x, f.y + mund * 1.8) > .12;
			const schub = wels ? frisst ? .5 : Math.max(0, Math.sin(this.t * 1.1 + f.ph)) * (1 + f.angst * 3) : f.puff ? 0 : 1;
			const v = f.geht ? 70 : f.rast || f.gestreichelt ? 0 : a.tempo * schub, e = Math.hypot(f.wx - f.x, f.wy - f.y) || 1;
			f.vx = (f.wx - f.x) / e * Math.min(v, e * 4); f.vy = (f.wy - f.y) / e * Math.min(v, e * 4);
			f.x += f.vx * dt; f.y += f.vy * dt;
			if (!f.geht) f.y = kl(f.y, this.oben + hh + 2, this.H - hh);
			if (Math.abs(f.vx) > 2 && !wels) f.dreh = Math.sign(f.vx);
			if (Math.abs(f.vy) > 6) f.ab = f.vy > 0;
			if (!f.puff) {
				const [b, h, kraft] = a.putzt, my = wels ? mund : hh * .5;
				this._kratzen(f.x, f.y + my, b * this.cw * 1.3, h * this.ch, 1 - Math.exp(-dt * kraft * 2));
			}
		}

		/** Muräne: steckt in einer Höhle, schaut heraus und zuckt bei Schreck zurück */
		_hoehlentier(f, dt) {
			const a = f.a, breit = a.fig.b * this.cw * f.z;
			f.angst = Math.max(0, f.angst - dt * .12); f.gestreichelt = Math.max(0, (f.gestreichelt || 0) - dt); f.fremd = 0; f.puff = 0;
			f.satt = Math.max(0, f.satt - dt); f.hunger = Math.min(1, f.hunger + dt / 150);
			if (!f.platz || !this.dekos.includes(f.platz)) {
				f.platz = this.dekos.find(p => p.D.hoehle && !this.fische.some(g => g !== f && g.platz === p));
				if (!f.platz) { f.weg = true; return; }
				f.aus = 0; f.dreh = f.seite = Math.random() < .5 ? -1 : 1;
			}
			const p = f.platz, [lx, ly] = p.D.loch || [0, 1], loch = (Math.round(p.x) + lx) * this.cw, z = this.zeiger;
			for (const w of this.wellen) {
				if (f.welle >= w.nr || w.r < Math.hypot(loch - w.x, f.y - w.y)) continue;
				f.welle = w.nr;
				f.angst = Math.min(1, f.angst + w.s * Math.max(0, 1 - w.r / (260 + 420 * w.s)) * 1.6 * this.o.scheu);
			}
			if (z.da && this.o.werkzeug === 'jagen' && Math.hypot(z.x - f.x, z.y - f.y) < 150) f.angst = 1;
			f.wT -= dt;
			if (f.wT < 0) { f.wT = zf(4, 12); f.ziel = Math.random() < .3 ? .12 : zf(.4, .85); if (f.aus < .15) f.dreh = f.seite = Math.random() < .5 ? -1 : 1; }
			let ziel = f.geht ? -.1 : f.angst > .25 ? 0 : f.ziel ?? .5;
			// Futter in Reichweite holt sie sich blitzschnell
			const kopf = f.x + f.dreh * breit * .45;
			if (f.hunger > .2 && f.angst < .25 && !f.geht) for (const q of this.futter) {
				const dx = (q.x - loch) * f.dreh;
				if (dx > 0 && dx < breit && Math.abs(q.y - f.y) < 45) { ziel = 1; if (Math.abs(q.x - kopf) < 16) { q.weg = true; f.hunger = Math.max(0, f.hunger - .35); f.satt = .5; this._melden('gefressen', { art: f.art }); } }
			}
			f.aus += (ziel - f.aus) * Math.min(1, dt * (f.angst > .25 || ziel === 1 ? 6 : .7));
			if (f.geht && f.aus < 0) { f.weg = true; return; }
			f.clip = loch - f.dreh * this.cw * 3;
			f.x = f.clip + f.dreh * (f.aus * breit - breit / 2);
			f.y = (this.bodenZ[kl(Math.round(p.x), 0, this.cols - 1)] - ly) * this.ch + Math.sin(this.t * .9 + f.ph) * 2;
			f.vx = f.dreh * 22; f.vy = 0; f.ph += dt * 2.2;
		}

		_dinge(dt) {
			for (const d of this.dinge) {
				const a = d.a, hh = a.fig.h * this.ch / 2;
				d.alt += dt;
				const ruhe = a.treibt === 0 ? this.oben + 2 : a.treibt === 1 ? this._bodenY(d.x) - hh + 3 : this.oben + (this.unten - this.oben) * a.treibt;
				if (a.treibt === 1) {
					if (!d.ruht) {
						d.vy += (a.sink - d.vy) * dt * 3;
						if (a.taumelt) d.x += Math.sin(d.alt * 5 + d.ph) * 60 * dt;
						d.y += d.vy * dt;
						if (d.y >= ruhe) {
							d.ruht = true;
							for (let i = 0; i < (a.sink > 100 ? 9 : 3); i++) this._symbol(d.x + zf(-26, 26), ruhe + hh - zf(0, 10), '.:,'[i % 3], [225, 195, 140], zf(.7, 1.5));
							if (a.sink > 100) this.welle(d.x, ruhe, .22);
						}
					} else d.y = ruhe;
				} else {
					d.vy += ((ruhe - d.y) * 2.2 - d.vy * 1.6) * dt;
					d.y += d.vy * dt + Math.sin(this.t * 1.6 + d.ph) * 3 * dt;
					d.vx += (Math.sin(this.t * .13 + d.ph) * 16 * this.o.stroemung - d.vx) * dt * .6;
					d.x += d.vx * dt;
					for (const w of this.wellen) if (Math.abs(Math.hypot(d.x - w.x, d.y - w.y) - w.r) < 22) d.vx += Math.sign(d.x - w.x) * w.s * 120 * dt * 4;
				}
				d.x = kl(d.x, 24, this.W - 24);
			}
		}

		_fisch(f, dt) {
			const { a } = f, o = this.o, z = this.zeiger, W = this.W;
			const scheu = a.scheu * o.scheu, neugier = a.neugier * o.neugier * f.eigen;
			const hb = a.fig.b * this.cw * f.z / 2, hh = a.fig.h * this.ch * f.z / 2;
			const schlaf = a.qualle || this.welt.sonne < .5 ? 0 : kl((this.dunkel - .45) * 2, 0, 1) * (1 - f.angst);
			f.hunger = Math.min(1, f.hunger + dt / 150);
			if (f.gross < 1) { f.gross = Math.min(1, f.gross + dt * o.lebenstempo / 40); f.z = f.gz * (.5 + .5 * f.gross); }
			f.angst = Math.max(0, f.angst - dt * .28);
			f.gestreichelt = Math.max(0, (f.gestreichelt || 0) - dt);
			f.satt = Math.max(0, f.satt - dt);
			if (f.fremd > 0) f.fremd = Math.max(0, f.fremd - dt / o.eingewoehnung);
			f.puff += ((a.puff && f.angst > .45 ? 1 : 0) - f.puff) * Math.min(1, dt * 5);

			/* Reiseziel */
			f.wT -= dt;
			if (f.wT < 0) {
				f.wT = zf(2.5, 7);
				if (Math.random() < .3) f.wx = -Math.sign(f.wx || 1);
				f.wx = Math.sign(f.wx || 1) * zf(.45, 1);
				if (f.luft < 0) { f.wy = this.oben + hh; f.wT = 14; }
				if (a.boden && Math.random() < .45) { f.wx *= .02; f.wT *= .7; }
				f.wy = this.oben + hh + (a.band[0] + Math.random() * (a.band[1] - a.band[0])) * (this.unten - this.oben - hh * 2);
				if (schlaf > .7 && o.gefuehle && Math.random() < .3) this._symbol(f.x, f.y - hh, 'z', [170, 190, 255], 2);
				if (Math.random() < .25 && !a.qualle) this._blase(f.x + f.seite * hb, f.y, true);
			}
			const boden = this._bodenY(f.x) - hh + (a.boden ? 3 : -3);
			if (a.boden) f.wy = boden;
			let zx = f.wx * .75, zy = kl((f.wy - f.y) / 90, -.5, .5), eile = 0;

			/* Artgenossen: Abstand, Ausrichtung, Zusammenhalt */
			let n = 0, mx = 0, my = 0, ax = 0, ay = 0;
			for (const g of this.fische) {
				if (g === f || g === f.kunde || g.kunde === f || g.a.scheibe || g.a.hoehle || g.tot) continue;
				const dx = g.x - f.x, dy = g.y - f.y;
				if (dx > 280 || dx < -280 || dy > 220 || dy < -220) continue;
				const d = Math.hypot(dx, dy) || 1;
				const nah = (hb + g.a.fig.b * this.cw * g.z / 2) * .62 * (a.schwarm ? o.abstand : 1) + 16;
				if (d < nah && a.boden === g.a.boden) { const k = (1 - d / nah) * 2.8; zx -= dx / d * k; zy -= dy / d * k; }
				if (g.art === f.art && a.schwarm && d < 230) { n++; mx += dx; my += dy; ax += g.vx; ay += g.vy; if (g.angst > f.angst + .3 && d < 90) f.angst += dt * 1.5 * scheu; }
				if (g.a.raeuber && !a.boden && !a.qualle && d < 190) {
					const k = (1 - d / 190) * 4;
					zx -= dx / d * k; zy -= dy / d * k; f.angst = Math.max(f.angst, k * .3 * o.scheu); eile = Math.max(eile, k * .5);
				}
				/* Das Licht des Anglers lockt Kleine an, bis sie ihn erkennen */
				if (g.a.lockt && a.klein && !a.boden && d < 260 && f.angst < .25) {
					const [x, y] = g.a.laterne, lx = g.x + g.dreh * (x + .5 - g.a.fig.b / 2) * this.cw - f.x, ly = g.y + (y - (g.a.fig.h - 1) / 2) * this.ch - f.y, e = Math.hypot(lx, ly) || 1;
					if (e > 34) { zx += lx / e * .7; zy += ly / e * .7; }
					else { f.angst = .8; f.vx -= lx / e * 160; f.vy -= ly / e * 90; if (!(g.satt > 0)) { g.satt = .6; if (o.gefuehle) this._symbol(g.x + g.dreh * hb, g.y + 14, 'schnapp', [255, 210, 170], .8); } }
				}
				/* Neuankömmlinge werden beäugt, aber mit Abstand */
				if (g.fremd > .25 && !f.fremd && neugier > .15 && d < 280 && f.angst < .3 && !a.boden && !a.schwarm + neugier > .5 && g.zuschauer < 3) {
					g.zuschauer++;
					const k = d > 115 ? .75 * neugier : -.7;
					zx += dx / d * k; zy += dy / d * k;
					if (o.gefuehle && Math.random() < dt * .1 && this.zeichen.filter(s => s.text === '?').length < 2) this._symbol(f.x, f.y - hh - 4, '?', [255, 240, 170]);
				}
				/* Revier: der Besitzer stellt Eindringlinge */
				if (a.revier && o.revier && !g.a.boden && !g.a.qualle && !g.a.raeuber && g.fremd + (g.art === f.art ? 1 : .35) > .3) {
					const hx = g.x - f.heim.x, hy = g.y - (this.oben + f.heim.t * (this.unten - this.oben)), r = 105 * o.revier;
					if (hx * hx + hy * hy < r * r) {
						zx += dx / d * 1.5; zy += dy / d * 1.5; eile = Math.max(eile, .7);
						if (d < 48) { g.angst = Math.max(g.angst, .55); g.vx += dx / d * 190 * dt; g.vy += dy / d * 120 * dt; if (o.gefuehle && Math.random() < dt * 1.5) this._symbol(f.x, f.y - hh, '!', [255, 110, 90], .9); }
					}
				}
			}
			if (n) {
				const s = a.schwarm * (1 - f.fremd * .8) * (1 - schlaf * .5);
				const md = Math.hypot(mx, my) || 1, ad = Math.hypot(ax, ay) || 1;
				const zus = Math.min(1, md / n / 115) * s * o.zusammenhalt;
				zx += mx / md * zus * 1.05 + ax / ad * s * o.ausrichtung * .85;
				zy += my / md * zus * 1.05 + ay / ad * s * o.ausrichtung * .5;
			}
			/* Jagd gibt es nur im Pflegemodus, sonst zieht der Barsch friedlich seine Bahnen */
			if (f.beute) {
				const b = f.beute, dx = b.x - (f.x + f.seite * hb * .8), dy = b.y - f.y, d = Math.hypot(dx, dy) || 1;
				f.jz += dt;
				if (b.weg || b.geht) f.beute = null;
				else {
					zx = dx / d * 3; zy = dy / d * 3; eile = 1 + Math.min(3.5, f.jz * .35);
					if (d < 24 || Math.hypot(b.x - f.x, b.y - f.y) < hb * .7) {
						b.weg = true; b.geht = true; f.beute = null; f.satt = .6;
						this._symbol(b.x, b.y, 'schnapp', [255, 170, 130], .9);
						for (let k = 0; k < 4; k++) this._blase(b.x + zf(-8, 8), b.y, k % 2);
						this._melden('erbeutet', { art: b.art });
					}
				}
			}
			if (f.gejagt) eile = Math.min(eile, .7);
			if (a.revier && o.revier && f.heim) {
				const hx = kl(f.heim.x, 60, W - 60) - f.x, hy = this.oben + f.heim.t * (this.unten - this.oben) - f.y, d = Math.hypot(hx, hy);
				if (d > 120) { zx += hx / d * 1.1; zy += hy / d * .7; }
			}

			/* Neu im Becken: Deckung in den Pflanzen suchen */
			if (f.fremd > .35 && !a.boden && !a.wohnt) {
				let best = null, bd = 1e9;
				// jeder Neuling bevorzugt eine andere Ecke, sonst drängen sich alle an einer Pflanze
				const lieb = (f.versteck || .5) * W;
				for (const p of this.pflanzen) if (p.P.deckung) { const d = Math.abs(p.x * this.cw - f.x) * .5 + Math.abs(p.x * this.cw - lieb); if (d < bd) { bd = d; best = p; } }
				if (best) { zx = zx * .4 + kl((best.x * this.cw - f.x) / 60, -1, 1) * f.fremd * 1.3; zy += kl((this.unten - 70 - f.y) / 90, -1, 1) * f.fremd * .8; }
			}

			/* Vor Tauchern weichen alle etwas zurück */
			for (const g of this.gaeste) if (g.a.vorn) {
				const [gx, gy] = this._gastOrt(g), dx = f.x - gx, dy = f.y - gy, r = g.fig.b * this.cw * .5 + 50, d = Math.hypot(dx, dy * 1.4) || 1;
				if (d < r) { const k = (1 - d / r) * 2.6; zx += dx / d * k; zy += dy / d * k; }
			}

			/* Das Wrack ist ein Versteck: erschrockene Kleine schlüpfen hinein und warten ab */
			f.drin = f.drin || 0;
			const wr = a.klein && !a.boden && !f.geht && this.wrack && this.bau === 1 ? this.wrack : null;
			if (wr && (f.angst > .45 || f.flucht)) {
				const dx = (wr.x + wr.D.loch[0]) * this.cw - f.x, dy = this._bodenY(wr.x * this.cw) - wr.D.loch[1] * this.ch - f.y, d = Math.hypot(dx, dy) || 1;
				if (!f.flucht && d < 620) f.flucht = zf(5, 12);
				if (f.flucht) {
					f.flucht = Math.max(0, f.flucht - dt);
					zx = dx / d * Math.min(2.5, d / 12); zy = dy / d * Math.min(2.5, d / 12); if (d > 30) eile = Math.max(eile, 1.2);
				}
				f.drin += ((f.flucht && d < 45 ? 1 : 0) - f.drin) * Math.min(1, dt * 4);
			} else { f.flucht = 0; f.drin = Math.max(0, f.drin - dt * 2); }

			/* Bewohner bleiben bei ihrer Pflanze und verkriechen sich darin */
			if (a.wohnt && !f.geht) {
				if (!f.haus || !this.pflanzen.includes(f.haus)) {
					const l = this.pflanzen.filter(p => p.art === a.wohnt && p.x < this.cols), voll = p => this.fische.reduce((n, g) => n + (g.haus === p), 0);
					f.haus = l.sort((p, q) => voll(p) - voll(q))[0];
				}
				const h = f.haus;
				if (h) {
					const s = h.triebe[0], rein = f.angst > .3 || schlaf > .5, hy = this._bodenY(h.x * this.cw) - Math.max(1.4, s.g * s.max * (this.unten - this.oben) / this.ch * (rein ? .45 : .95)) * this.ch;
					const dx = h.x * this.cw - f.x, dy = hy - f.y, d = Math.hypot(dx, dy) || 1, k = rein ? 2.2 : d > 58 ? 1.6 : .25;
					if (d > (rein ? 9 : 24)) { zx = zx * .5 + dx / d * k; zy = zy * .5 + dy / d * k; if (d > 200) eile = Math.max(eile, .8); }
				}
			}

			/* Putzer suchen sich einen größeren Fisch, der dabei stillhält */
			if (a.pflegt && !f.geht && f.angst < .4) {
				f.kT = (f.kT ?? zf(2, 8)) - dt;
				if (f.kunde && (f.kT < 0 || f.kunde.weg || f.kunde.geht || f.kunde.angst > .4)) { f.kunde = null; f.kT = zf(6, 16); }
				if (!f.kunde && f.kT < 0) {
					const l = this.fische.filter(g => g.a.fig.h > 2 && !g.geht && !g.tot && !g.a.klein && !g.a.qualle && !g.a.scheibe && !g.a.boden && !g.a.wohnt && !g.a.raeuber && g.angst < .3 && Math.hypot(g.x - f.x, g.y - f.y) < 520);
					f.kunde = l[Math.random() * l.length | 0] || null; f.kT = f.kunde ? zf(9, 15) : 3;
				}
				const g = f.kunde;
				if (g) {
					const b = g.a.fig.b * this.cw * .4, px = g.x + Math.sin(this.t * .7 + f.ph * .1) * b, py = g.y + Math.cos(this.t * .9) * g.a.fig.h * this.ch * .38;
					const dx = px - f.x, dy = py - f.y, d = Math.hypot(dx, dy) || 1;
					zx = dx / d * Math.min(2, d / 14); zy = dy / d * Math.min(2, d / 14); eile = d > 80 ? .9 : .2;
					if (d < b + 20) { g.gestreichelt = .3; if (o.gefuehle && Math.random() < dt * .5) this._symbol(f.x, f.y - 10, '*', [190, 240, 255], .9); }
				}
			}

			/* Lungenatmer holen Luft */
			if (a.atmet) {
				f.luft = (f.luft ?? zf(15, 60)) - dt;
				if (f.luft < 0) {
					f.wy = this.oben + hh; zy = Math.min(zy, -.6);
					if (f.y < this.oben + hh + 14) { f.luft = zf(60, 120); f.wT = 0; for (let k = 0; k < 7; k++) this._symbol(f.x + f.seite * hb + zf(-10, 10), this.oben + zf(-2, 10), 'o°.'[k % 3], [220, 245, 255], zf(.5, 1.2)); }
				}
			}

			/* Tarnung: ruhig in der Farbe der Umgebung, bei Schreck rot und mit Tintenwolke */
			if (a.tarnt) {
				let nah = this.pal.sand, bd = 90;
				for (const p of this.pflanzen) { const d = Math.abs(p.x * this.cw - f.x); if (d < bd) { bd = d; nah = p.farben[1]; } }
				const rot = f.angst > .3, ziel = rot ? [255, 90, 70] : nah, q = Math.min(1, dt * (rot ? 6 : .8));
				f.haut = f.haut || [...f.pal.a];
				for (let i = 0; i < 3; i++) f.haut[i] += (ziel[i] - f.haut[i]) * q;
				f.pal = { a: f.haut, b: f.haut.map(v => v * .8), w: f.pal.w };
				f.tinte = Math.max(0, (f.tinte || 0) - dt);
				if (f.angst > .6 && !f.tinte && !f.fremd) { f.tinte = 14; for (let k = 0; k < 16; k++) this._symbol(f.x - f.seite * zf(0, 46), f.y + zf(-22, 16), '@%#&'[k % 4], [96, 74, 140], zf(1.4, 3.2)); }
			}

			/* Futter */
			if (f.hunger > .18 && f.angst < .4 && !a.qualle && this.futter.length) {
				let best = null, bd = a.boden ? 260 : 420 * (.5 + f.hunger);
				for (const p of this.futter) { if (a.boden && p.y < boden - 34) continue; const d = Math.hypot(p.x - f.x, p.y - f.y); if (d < bd) { bd = d; best = p; } }
				if (best) {
					const dx = best.x - (f.x + f.seite * hb * .7), dy = best.y - f.y, d = Math.hypot(dx, dy) || 1;
					zx = zx * .25 + dx / d * 1.7; zy = zy * .25 + dy / d * 1.7; eile = Math.max(eile, .55);
					if (d < 13 || Math.abs(best.x - f.x) < hb && Math.abs(dy) < 13) {
						best.weg = true; f.hunger = Math.max(0, f.hunger - .3); f.satt = .5; f.vertrauen = Math.min(1, f.vertrauen + .03);
						this._melden('gefressen', { art: f.art });
					}
				}
			}

			/* Fremdkörper: erst meiden, dann untersuchen, dann ignorieren */
			for (const d of this.dinge) {
				const dx = d.x - f.x, dy = d.y - f.y, e = Math.hypot(dx, dy) || 1;
				if (d.alt < 6 && e < 130) { const k = (1 - e / 130) * 2.4 * (.4 + scheu); zx -= dx / e * k; zy -= dy / e * k; f.angst = Math.max(f.angst, .25 * scheu); }
				else if (d.alt > 6 && d.alt < 50 && e < 330 && e > hb + 26 && f.angst < .25 && !a.schwarm + neugier > .55) { zx += dx / e * neugier * .85; zy += dy / e * neugier * .85; }
			}

			/* Zeiger: jagen, locken, streicheln */
			if (z.da && !this._zieht && !a.qualle) {
				const dx = z.x - f.x, dy = z.y - f.y, d = Math.hypot(dx, dy) || 1, w = o.werkzeug;
				if (w === 'jagen' && d < 170) {
					const k = 1 - d / 170;
					zx -= dx / d * k * 5; zy -= dy / d * k * 4; eile = Math.max(eile, k * 1.6); f.angst = Math.max(f.angst, k * .9);
					f.vertrauen = Math.max(0, f.vertrauen - dt * .15);
				} else if (w === 'locken' && d < 420 && f.angst < .5) {
					const k = d > 60 ? (z.gedrueckt ? 1.9 : 1.1) : -.4;
					zx += dx / d * k; zy += dy / d * k * .9; if (z.gedrueckt) eile = Math.max(eile, .35);
				} else if (z.tempo > 1100 && d < 130 && w !== 'fuettern') {
					zx -= dx / d * 2 * scheu; zy -= dy / d * 2 * scheu; f.angst = Math.max(f.angst, .45 * scheu * (1 - f.vertrauen * .7));
				} else if (w === 'streicheln' && z.ruhe > 1.2 && d < 260 && d > hb && f.angst < .2 && neugier * (.35 + f.vertrauen) > .4) {
					zx += dx / d * .8; zy += dy / d * .8;
				}
			}

			/* Druckwellen treffen erst, wenn die Front da ist */
			for (const w of this.wellen) {
				if (f.welle >= w.nr) continue;
				const dx = f.x - w.x, dy = f.y - w.y, d = Math.hypot(dx, dy) || 1;
				if (w.r < d) continue;
				f.welle = w.nr;
				const k = w.s * Math.max(0, 1 - d / (260 + 420 * w.s)) * (.35 + scheu);
				if (k < .04 || a.qualle) continue;
				f.vx += dx / d * k * 330; f.vy += dy / d * k * 190;
				f.angst = Math.min(1, f.angst + k * 1.3); f.vertrauen = Math.max(0, f.vertrauen - k * .12);
				f.wx = Math.sign(dx) || 1; f.wT = zf(1.5, 3);
				if (o.gefuehle && k > .5 && Math.random() < .3) this._symbol(f.x, f.y - hh, '!', [255, 235, 150], .8);
			}

			/* Hinaus, wenn das Becken zu klein geworden ist */
			const rand = hb + 14, tor = this.verbund && !a.revier && !a.wohnt && !a.boden ? this.verbund.offen : ZU;
			if (f.geht) { const s = tor.links !== tor.rechts ? (tor.links ? 1 : -1) : f.x > W / 2 ? 1 : -1; zx = s * 2; if (f.eilig) zy *= .3; eile = Math.max(eile, .8); }
			else {
				if (f.x < rand && !tor.links) { zx += (rand - f.x) / rand * 2.4; if (f.wx < 0) f.wx = -f.wx; }
				if (f.x > W - rand && !tor.rechts) { zx -= (f.x - W + rand) / rand * 2.4; if (f.wx > 0) f.wx = -f.wx; }
			}

			/* Geschwindigkeit */
			const staerke = Math.hypot(zx, zy) || 1, k = Math.min(1, staerke) / staerke;
			const v = (f.eilig ? Math.max(a.tempo, 85) : a.tempo) * f.eigen * (1 + eile * 1.5 + f.angst * 1.6) * (1 - schlaf * .72) * (f.gestreichelt ? .25 : 1) * (1 - f.fremd * .3);
			const traeg = Math.min(1, dt * (1.6 + f.angst * 4 + eile * 2));
			f.vx += (zx * k * v - f.vx) * traeg;
			f.vy += (zy * k * v * .8 - f.vy) * traeg;
			if (a.qualle) { const p = Math.sin(this.t * 1.5 + f.ph); f.vy = (p > 0 ? -p * 20 : 7) + kl((f.wy - f.y) / 14, -12, 12); f.vx = f.wx * 5 + o.stroemung * 4; }
			f.x += f.vx * dt; f.y += f.vy * dt;
			// Bodentiere sinken, wenn sie oben eingesetzt werden
			if (a.boden && f.y < boden - 30) f.y += 48 * dt;
			// durch die offene Seite ins Nachbarbecken
			if (!f.geht && !f.beute) {
				if (tor.links && f.x < -hb - 6 && f.vx < 0) return this.verbund.hinueber(f, -1);
				if (tor.rechts && f.x > W + hb + 6 && f.vx > 0) return this.verbund.hinueber(f, 1);
			}
			const dach = this.oben + hh + 3;
			if (f.y < dach) { f.y = dach; f.vy = Math.max(0, f.vy); }
			if (f.y > boden) { f.y = a.boden ? boden : Math.max(boden, f.y - 90 * dt); f.vy = Math.min(0, f.vy); }

			/* Wenden */
			if (!a.qualle) {
				if (Math.abs(f.vx) > 5) f.seite = Math.sign(f.vx);
				f.dreh = kl(f.dreh + kl(f.seite - f.dreh, -1, 1) * dt * (5 + f.angst * 9), -1, 1);
			}
			f.ph += dt * (2.5 + Math.hypot(f.vx, f.vy) * .11);

			/* Pflanzen anstoßen */
			if (Math.abs(f.vx) > 12) for (const p of this.pflanzen) {
				const dx = p.x * this.cw - f.x;
				if (dx < 30 && dx > -30) for (const s of p.triebe) if (f.y > this.unten - s.g * s.max * (this.unten - this.oben)) s.bv += kl(f.vx / 26, -4, 4) * dt * (a.klein ? .8 : 2.6);
			}
		}

		/* ---------- Zeichnen ---------- */

		_setz(x, y, code, r, g, b, eigen = 0) {
			x = Math.round(x); y = Math.round(y);
			if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return;
			const i = y * this.cols + x, j = i * 3, d = this.farbB.data, L = this.L, k = i * 4;
			this.zch[i] = code;
			d[k] = r * (L[j] * 1.3 + eigen); d[k + 1] = g * (L[j + 1] * 1.3 + eigen); d[k + 2] = b * (L[j + 2] * 1.3 + eigen);
		}

		_zeichnen() {
			const { ctx, cols, rows, zch, L, strahl, cw, ch, o, W, H, dpr, t } = this;
			const pal = this.pal, fd = this.farbB.data, gd = this.grundB.data;
			this._licht();

			/* 1. Wasser: Hintergrundfarbe und Zeichen nach Helligkeit */
			const drift = t * 1.1 * o.stroemung, oz = Math.floor(this.oben / ch), flaeche = this.bepflanzt.oberflaeche;
			for (let y = 0, i = 0, j = 0, k = 0; y < rows; y++) {
				const tief = kl((y - oz) / (rows - oz), 0, 1);
				const r = pal.oben[0] + (pal.unten[0] - pal.oben[0]) * tief, g = pal.oben[1] + (pal.unten[1] - pal.oben[1]) * tief, b = pal.oben[2] + (pal.unten[2] - pal.oben[2]) * tief;
				const luft = y < oz && flaeche;
				for (let x = 0; x < cols; x++, i++, j += 3, k += 4) {
					const h = luft ? .1 : .4;
					gd[k] = r * L[j] * h + 3; gd[k + 1] = g * L[j + 1] * h + 5; gd[k + 2] = b * L[j + 2] * h + 9;
					if (luft) { zch[i] = 32; continue; }
					const korn = hash(Math.floor(x + drift * (1 + (y % 3) * .3)), y);
					const v = strahl[i] * 9.5 + (korn > .93 ? 2.2 : korn * .9);
					zch[i] = RAMPE.charCodeAt(kl(v | 0, 0, 12));
					const hell = .62 + strahl[i] * 1.1;
					fd[k] = r * L[j] * hell + 8; fd[k + 1] = g * L[j + 1] * hell + 10; fd[k + 2] = b * L[j + 2] * hell + 16;
				}
			}

			/* 2. Oberfläche */
			const stark = .5 + o.stroemung * .6;
			if (flaeche) for (let x = 0; x < cols; x++) {
				const s = Math.sin(x * .21 + t * 1.3 * stark) + Math.sin(x * .083 - t * .8 * stark) * 1.1;
				this._setz(x, oz, s > .95 ? 94 : s > -.6 ? 126 : 45, 190, 235, 250, .16);
				if (s < -.9) this._setz(x, oz + 1, 126, 120, 190, 220, .08);
			}
			if (this.lampeAn > .02 || o.lampe) this._lampeZeichnen();

			/* 3. Sand */
			for (let x = 0; x < cols; x++) for (let y = this.bodenZ[x]; y < rows; y++) {
				const h = hash(x, y), tiefe = y - this.bodenZ[x], c = tiefe === 0 ? (h < .5 ? 46 : h < .8 ? 44 : 95) : '.:,;.%:o'.charCodeAt(h * 8 | 0);
				const f = (.75 + h * .35) * (1 - tiefe * .07), i = (y * cols + x);
				this._setz(x, y, c, pal.sand[0] * f, pal.sand[1] * f, pal.sand[2] * f, .06);
				gd[i * 4] += pal.sand[0] * L[i * 3] * .3; gd[i * 4 + 1] += pal.sand[1] * L[i * 3 + 1] * .28; gd[i * 4 + 2] += pal.sand[2] * L[i * 3 + 2] * .24;
			}

			/* 4. Deko und Pflanzen */
			const deko = p => {
				// beim Wechsel der Welt versinkt sie im Sand
				const D = p.D, x0 = Math.round(p.x) - (D.fig.b >> 1), y0 = this.bodenZ[kl(Math.round(p.x), 0, cols - 1)] - D.fig.h + 1, tief = Math.round((1 - this.bau) * D.fig.h);
				for (let y = 0; y < D.fig.h - tief; y++) {
					const z = D.fig.rechts[y], a = z.search(/\S/), e = z.trimEnd().length, offen = D.voll && y < (D.fig.h < 9 ? 3 : D.voll);
					for (let x = a; x < e; x++) if (!offen || z[x] !== ' ') this._setz(x0 + x, y0 + y + tief, z.charCodeAt(x), ...(D.palette && D.palette[D.fig.fr[y][x]] || D.farbe || D.palette.s), D.eigen || .05);
				}
			};
			for (const p of this.dekos) if (!p.D.hoehle) deko(p);
			this.dachNeu.fill(1e9);
			for (const p of this.pflanzen) this._pflanze(p);
			// Höhlen bleiben frei sichtbar
			for (const p of this.dekos) if (p.D.hoehle) deko(p);
			[this.dach, this.dachNeu] = [this.dachNeu, this.dach];

			/* 5. Zellen unter den Zeichen der Tiere freiräumen, damit sie lesbar bleiben */
			for (const f of this.fische) this._freiraeumen(f, this._figur(f));
			for (const d of this.dinge) this._freiraeumen({ x: d.x, y: d.y, z: 1 }, d.a.fig);

			/* 6. Alles auf den Canvas: Zeilen weiß setzen, dann Zellfarben hineinstanzen */
			const [glyph, farb, grund, schein] = this._bild;
			if (pal.mono) { this._mono(fd, pal.mono); this._mono(gd, pal.mono); }
			farb.getContext('2d').putImageData(this.farbB, 0, 0);
			grund.getContext('2d').putImageData(this.grundB, 0, 0);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
			ctx.imageSmoothingEnabled = true;
			ctx.drawImage(grund, 0, 0, cols * cw, rows * ch);
			this._mal = pal.mono;
			ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
			for (const w of this.gaeste) if (!w.a.vorn) this._gastMalen(w);
			const g = glyph.getContext('2d');
			g.setTransform(dpr, 0, 0, dpr, 0, 0);
			g.globalCompositeOperation = 'source-over';
			g.clearRect(0, 0, W, H);
			g.font = `${this.px}px ${SCHRIFT}`; g.textBaseline = 'middle'; g.fillStyle = '#fff';
			if ('fontKerning' in g) g.fontKerning = 'none';
			for (let y = 0; y < rows; y++) g.fillText(String.fromCharCode.apply(null, zch.subarray(y * cols, (y + 1) * cols)), 0, (y + .5) * ch);
			g.globalCompositeOperation = 'source-in';
			g.imageSmoothingEnabled = false;
			g.drawImage(farb, 0, 0, cols * cw, rows * ch);
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.drawImage(glyph, 0, 0);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

			/* 7. Bewegliches frei zwischen den Zellen */
			ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
			this._mal = pal.mono;
			this._schrift(1);
			for (const s of this.flocken || []) this._glyph(s.c, s.x, s.y, [170, 190, 215], this._lichtBei(s.x, s.y), .22);
			for (const b of this.blasen) {
				if (b.dauer) ctx.globalAlpha = Math.max(0, 1 - b.alt / b.dauer);
				this._glyph(b.c, b.x, b.y, b.f || [190, 235, 255], this._lichtBei(b.x, b.y), .2);
				ctx.globalAlpha = 1;
			}
			for (const w of this.gaeste) if (w.a.vorn) this._gastMalen(w);
			this._schrift(1);
			for (const p of this.futter) this._glyph(p.c, p.x, p.y, [255, 190, 110], this._lichtBei(p.x, p.y), .35);
			for (const d of this.dinge) this._ding(d);
			for (const f of this.fische) if (!f.a.scheibe) this._fischMalen(f);
			// Putztiere sitzen innen am Glas: vor den Fischen, aber hinter dem Algenbelag
			for (const f of this.fische) if (f.a.scheibe) this._fischMalen(f);
			ctx.globalAlpha = 1;
			if (this.algenAnteil) this._algenMalen();
			this._schrift(1);
			for (const s of this.zeichen) { ctx.globalAlpha = Math.min(1, (s.dauer - s.t) * 2); this._text(s.text, s.x, s.y, s.farbe); }
			ctx.globalAlpha = 1;

			/* 8. Leuchten: verkleinert und weich darübergelegt */
			if (o.leuchten > .01) {
				const s = schein.getContext('2d');
				s.globalCompositeOperation = 'copy';
				s.drawImage(this.canvas, 0, 0, schein.width, schein.height);
				s.globalCompositeOperation = 'multiply';
				s.drawImage(schein, 0, 0);
				ctx.globalCompositeOperation = 'lighter';
				ctx.globalAlpha = Math.min(1, o.leuchten * 1.5);
				ctx.imageSmoothingQuality = 'high';
				ctx.drawImage(schein, 0, 0, W, H);
				ctx.globalCompositeOperation = 'source-over';
				ctx.globalAlpha = 1;
			}
			this._zeigerMalen();
		}

		/* Algen sitzen vorn auf dem Glas: grüner Schleier plus Zeichen in drei Stufen */
		_algenMalen() {
			const { ctx, cols, rows, alge, cw, ch } = this, hell = .24 + .54 * (1 - this.dunkel), d = this.farbB.data;
			for (let i = 0, k = 0; i < alge.length; i++, k += 4) { d[k] = 46 * hell; d[k + 1] = 84 * hell; d[k + 2] = 26 * hell; d[k + 3] = alge[i] * 150; }
			const c = this._bild[1];
			c.getContext('2d').putImageData(this.farbB, 0, 0);
			for (let k = 3; k < d.length; k += 4) d[k] = 255;
			ctx.imageSmoothingEnabled = true;
			ctx.drawImage(c, 0, 0, cols * cw, rows * ch);
			ctx.font = `${this.px}px ${SCHRIFT}`; ctx.textAlign = 'left';
			const stufen = [[.15, .4, '.,:', [105, 150, 60]], [.4, .7, ';%*', [110, 175, 62]], [.7, 9, '&%#', [135, 195, 75]]];
			for (const [von, bis, z, f] of stufen) {
				ctx.fillStyle = this._rgb(f[0] * hell, f[1] * hell, f[2] * hell);
				for (let y = 0; y < rows; y++) {
					let s = '', da = false;
					for (let x = 0; x < cols; x++) {
						const a = alge[y * cols + x], h = a >= von && a < bis ? hash(x + 7, y + 40) : 1;
						if (h < .35 + a * .5) { s += z[h * 40 % 3 | 0]; da = true; } else s += ' ';
					}
					if (da) ctx.fillText(s, 0, (y + .5) * ch);
				}
			}
			ctx.textAlign = 'center';
		}

		_mono(d, m) { const n = 1 - m; for (let k = 0; k < d.length; k += 4) { const v = (d[k] * .35 + d[k + 1] * .5 + d[k + 2] * .15) * m; d[k] = d[k] * n + v * .35; d[k + 1] = d[k + 1] * n + v * 1.25; d[k + 2] = d[k + 2] * n + v * .5; } }

		_lampeZeichnen() {
			const x = Math.round(this.o.lampeX * this.W / this.cw), f = hexRgb(this.o.lampeFarbe), an = this.lampeAn * Math.min(1.2, .35 + this.o.lampeHell);
			const bild = '/=[::::::]=\\';
			for (let i = 0; i < 12; i++) {
				const licht = i > 2 && i < 9;
				const [r, g, b] = licht ? f : [150, 160, 170];
				this._setz(x - 6 + i, 0, licht ? 61 : 95, 150, 160, 170, .7);
				this._setz(x - 6 + i, 1, bild.charCodeAt(i), r, g, b, licht ? .15 + an * .9 : .7);
			}
		}

		_pflanze(p) {
			const P = p.P, { t, o, rows, cols, bau } = this, [c0, c1] = p.farben;
			const tiefe = rows - this.sandH - this.oben / this.ch;
			for (const s of p.triebe) {
				const fuss = p.x + s.dx, fz = this.bodenZ[kl(Math.round(fuss), 0, cols - 1)];
				const h = s.g * s.max * tiefe * bau, n = Math.max(bau < .05 ? 0 : 1, Math.ceil(h));
				if (!n) continue;
				if (FORMEN[P.art]) { this._koralle(p, s, n, Math.round(fuss), fz); continue; }
				let alt = fuss, x = fuss, y = fz;
				for (let i = 0; i < n; i++) {
					const q = (i + 1) / Math.max(n, 5);
					const wieg = Math.sin(t * (.55 + o.stroemung * .5) + p.x * .17 + s.ph * .25 - i * .17) * (.35 + o.stroemung * 1.5) * P.wind * q ** 1.4 + s.b * q ** 1.5;
					x = fuss + wieg; y = fz - 1 - i;
					const f = i / n, w = s.w, r = (c0[0] + (c1[0] - c0[0]) * f) * (1 - w) + 135 * w, g = (c0[1] + (c1[1] - c0[1]) * f) * (1 - w) + 98 * w, b = (c0[2] + (c1[2] - c0[2]) * f) * (1 - w) + 48 * w;
					const neig = Math.round(x) - Math.round(alt), spitze = i === n - 1;
					switch (P.art) {
						case 'band':
							this._setz(x, y, neig > 0 ? 47 : neig < 0 ? 92 : spitze ? 39 : (i + (s.ph | 0)) % 4 < 2 ? 40 : 41, r, g, b, .1); break;
						case 'feder': {
							const w = spitze ? 0 : Math.min(3, 1 + (n - i) * .35 | 0);
							this._setz(x, y, spitze ? 94 : 124, r, g, b, .1);
							for (let k = 1; k <= w; k++) { this._setz(x - k, y, i % 2 ? 92 : 96, r * .85, g * .85, b * .85, .03); this._setz(x + k, y, i % 2 ? 47 : 39, r * .85, g * .85, b * .85, .03); }
							break;
						}
						case 'blatt':
							this._setz(x, y, 124, r * .7, g * .7, b * .7, .04);
							if (spitze) this._setz(x, y, 42, r, g, b, .06);
							else if (i % 2) { this._setz(x - 1, y, 123, r, g, b, .1); this._setz(x + 1, y, 125, r, g, b, .1); }
							break;
						case 'busch':
							for (let k = -(3 + n - i); k <= 3 + n - i; k++) if (hash(k + p.i * 31, i) < .84) this._setz(x + k, y, '(@&)Q%'.charCodeAt(hash(k + p.i * 17, i + 5) * 6 | 0), r, g, b, .1);
							break;
						case 'gras':
							this._setz(x, y, neig > 0 ? 47 : neig < 0 ? 92 : spitze ? 44 : 124, r, g, b, .1);
					}
					alt = x;
				}
				if (P.art !== 'gras') for (let k = -1; k <= 1; k++) { const c = Math.round(x) + k; if (c >= 0 && c < cols) this.dachNeu[c] = Math.min(this.dachNeu[c], y + 1); }
			}
		}

		/** feste Wuchsform aus FORMEN; sie wird nur neu gerechnet, wenn die Koralle eine Zeile wächst */
		_koralle(p, s, n, fuss, fz) {
			if (s.fn !== n) { s.fn = n; s.form = FORMEN[p.P.art](n, k => hash(p.i * 7 + k, 50)); }
			const { t, o, cols } = this, [c0, c1] = p.farben, w = s.w, eigen = .24 + (p.P.glut ? Math.max(0, this.dunkel - .3) * p.P.glut : 0);
			for (const [dx, dy, c, q, aus, ph] of s.form) {
				const x = Math.round(fuss + dx + (aus ? (Math.sin(t * (.7 + o.stroemung * .6) + p.x * .2 + (ph || 0) - dy * .25) * (.4 + o.stroemung * 1.2) * p.P.wind + s.b * .3) * aus : 0)), y = fz - 1 - dy;
				// verblüht ausgeblichen, nicht braun
				this._setz(x, y, c.charCodeAt(0), (c0[0] + (c1[0] - c0[0]) * q) * (1 - w) + 235 * w, (c0[1] + (c1[1] - c0[1]) * q) * (1 - w) + 232 * w, (c0[2] + (c1[2] - c0[2]) * q) * (1 - w) + 222 * w, eigen);
				if (x >= 0 && x < cols && dy > 0) this.dachNeu[x] = Math.min(this.dachNeu[x], y + 1);
			}
		}

		_figur(f) { return f.ab && f.a.figAb ? f.a.figAb : f.puff > .5 ? f.a.figPuff : f.a.fig2 && Math.sin(this.t * (f.a.schlag || 1.5) + f.ph * .2) > 0 ? f.a.fig2 : f.a.fig; }

		_freiraeumen(f, fig) {
			const s = f.dreh === undefined ? 1 : Math.max(.3, Math.abs(f.dreh)), { cw, ch, cols, rows, zch } = this;
			for (let y = 0; y < fig.h; y++) {
				const z = f.dreh < 0 ? fig.links[y] : fig.rechts[y], zy = Math.floor((f.y + (y - (fig.h - 1) / 2) * ch * f.z) / ch);
				if (zy < 0 || zy >= rows) continue;
				// nur unter den Zeichen selbst, dazwischen bleibt das Tier durchsichtig
				for (let k = 0; k < fig.b; k++) {
					if (z[k] === ' ') continue;
					const x0 = Math.max(0, Math.floor((f.x + (k - fig.b / 2) * cw * f.z * s) / cw)), x1 = Math.min(cols, Math.ceil((f.x + (k + 1 - fig.b / 2) * cw * f.z * s) / cw));
					for (let x = x0; x < x1; x++) if (f.clip === undefined || (x * cw - f.clip) * f.dreh > 0) zch[zy * cols + x] = 32;
				}
			}
		}

		_schrift(z) { if (z !== this._z) { this._z = z; } this.ctx.font = `bold ${(this.px * z).toFixed(1)}px ${SCHRIFT}`; }

		_rgb(r, g, b) {
			if (this._mal) { const m = this._mal, n = 1 - m, v = (r * .35 + g * .5 + b * .15) * m; r = r * n + v * .4; g = g * n + v * 1.25; b = b * n + v * .55; }
			return `rgb(${Math.min(255, r) | 0},${Math.min(255, g) | 0},${Math.min(255, b) | 0})`;
		}
		_glyph(c, x, y, f, l, eigen) {
			this.ctx.fillStyle = this._rgb(f[0] * (l[0] + eigen), f[1] * (l[1] + eigen), f[2] * (l[2] + eigen));
			this.ctx.fillText(c, x, y);
		}
		_text(text, x, y, f) { this.ctx.fillStyle = this._rgb(...f); this.ctx.fillText(text, x, y); }

		_ding(d) {
			const fig = d.a.fig, l = this._lichtBei(d.x, d.y), { cw, ch } = this;
			const blitz = d.a.glitzert && Math.sin(this.t * 3 + d.ph) > .85 ? .8 : 0;
			for (let y = 0; y < fig.h; y++) for (let x = 0; x < fig.b; x++) {
				const c = fig.rechts[y][x];
				if (c !== ' ') this._glyph(c, d.x + (x - (fig.b - 1) / 2) * cw, d.y + (y - (fig.h - 1) / 2) * ch, d.a.farbe, l, .22 + blitz);
			}
		}

		_fischMalen(f) {
			const { cw, ch, t, o } = this, a = f.a, fig = this._figur(f), links = f.dreh < 0, s = Math.max(.12, Math.abs(f.dreh));
			const zeilen = links ? fig.links : fig.rechts, farben = links ? fig.fl : fig.fr, sg = links ? -1 : 1;
			let px = f.x, py = f.y;
			if (o.raster) { px = Math.round(px / cw) * cw; py = Math.round(py / ch) * ch; }
			this._schrift(f.z);
			this.ctx.globalAlpha = f.tot ? kl((14 - f.tot) / 6, 0, 1) : Math.max(0, f.klar ?? 1) * (1 - .88 * (f.drin || 0));
			const l = this._lichtBei(f.x, f.y), blass = f.tot ? .8 : f.fremd * .55, eigen = a.leuchtet ? .35 + this.dunkel * .4 : .32;
			const lauf = Math.hypot(f.vx, f.vy), amp = o.raster || a.steif || a.qualle || a.scheibe || f.tot ? 0 : Math.min(3.2, .5 + lauf * .028) * f.z * (a.wellig || 1);
			const steig = o.raster || a.wohnt && a.steif || a.qualle || a.scheibe || f.tot ? 0 : kl(f.vy / (Math.abs(f.vx) + 26), -.35, .35);
			// beim Wenden rücken die Zeichen zusammen; wer zu dicht stünde, entfällt
			const schritt = Math.max(1, Math.round(.62 / s));
			for (let y = 0; y < fig.h; y++) for (let x = 0; x < fig.b; x++) {
				const c = f.tot && zeilen[y][x] === 'O' ? 'x' : zeilen[y][x];
				if (c === ' ' || schritt > 1 && (x - (fig.b >> 1)) % schritt) continue;
				const rel = (x - (fig.b - 1) / 2) * cw * f.z * s;
				if (f.clip !== undefined && (px + rel - f.clip) * f.dreh < 0) continue;
				const vonKopf = links ? x / fig.b : 1 - (x + 1) / fig.b;
				const welle = Math.sin(f.ph * 1.6 - vonKopf * 4.2) * amp * vonKopf;
				let p = f.pal[farben[y][x]] || [220, 220, 220];
				if (a.schillert && a.schillert.includes(farben[y][x])) p = hsl(t * 90 + y * 35 + x * 22 + f.ph * 4, .9, .66);
				if (blass) p = [p[0] + (165 - p[0]) * blass, p[1] + (175 - p[1]) * blass, p[2] + (185 - p[2]) * blass];
				this._glyph(c, px + rel, py + (y - (fig.h - 1) / 2) * ch * f.z + welle + steig * rel * sg, p, l, (a.glueht && a.glueht.includes(farben[y][x]) ? .55 + this.dunkel * .5 : eigen) + (f.satt > .3 ? .3 : 0));
			}
		}

		_zeigerMalen() {
			const z = this.zeiger;
			if (!z.da || this._zieht || z.y < this.ch * 2.4 && this.o.lampe && Math.abs(z.x - this.o.lampeX * this.W) < this.cw * 8) return;
			const bild = { streicheln: 'd(^_^)b', fuettern: '\\.:./', klopfen: z.gedrueckt ? '[!!]' : '[!]', jagen: '>:E', locken: z.gedrueckt ? '((o))' : '(o)', einwerfen: { stein: '(_:)', muenze: '($)', flasche: '[=~=]-', ente: "('>" }[this.o.koerper], kescher: '\\###/', putzen: '[=====]' }[this.o.werkzeug];
			const text = this.o.werkzeug === 'streicheln' ? 'm' : bild;
			this.ctx.font = `bold ${this.px * 1.25}px ${SCHRIFT}`;
			this.ctx.lineWidth = 4; this.ctx.strokeStyle = 'rgba(2,10,16,.8)'; this.ctx.lineJoin = 'round';
			this.ctx.strokeText(text === 'm' ? '\\,,,/' : text, z.x, z.y);
			this.ctx.fillStyle = '#fff3d6';
			this.ctx.fillText(text === 'm' ? '\\,,,/' : text, z.x, z.y);
		}

		/* ---------- Takt ---------- */

		_takt(jetzt) {
			if (this._weg) return;
			this._raf = requestAnimationFrame(this._takt);
			const dt = Math.min(.05, (jetzt - (this._letzt || jetzt)) / 1000);
			this._letzt = jetzt;
			// In der Pause wird nur ab und zu gezeichnet, damit Licht und Regler sichtbar bleiben
			if (this.pause && (this._pz = (this._pz || 0) + 1) % 4) return;
			const a = performance.now();
			this._zeit(dt);
			if (dt && this.o.tempo && !this.pause) this._schritt(dt * this.o.tempo);
			this._zeichnen();
			this.dauer = (this.dauer || 8) * .95 + (performance.now() - a) * .05;
		}

		/** ein einzelnes Bild rechnen und zeichnen; ab dem ersten Aufruf ruht die eigene Schleife */
		bild(dt) {
			cancelAnimationFrame(this._raf);
			this._zeit(dt);
			if (this.o.tempo) this._schritt(dt * this.o.tempo);
			this._zeichnen();
			return this;
		}

		pausieren(an = !this.pause) { this.pause = !!an; this._melden('pause', { pause: this.pause }); return this; }
	}

	Aquarium.version = VERSION;
	Aquarium.STANDARD = STANDARD;
	Aquarium.GRENZEN = GRENZEN;
	Aquarium.WERKZEUGE = WERKZEUGE;
	Aquarium.welt = global.AquariumArten.welt;
	Aquarium.WELTEN = WELTEN;
	Aquarium.von = el => el && el._aquarium || null;
	global.Aquarium = Aquarium;
})(typeof window !== 'undefined' ? window : globalThis);
