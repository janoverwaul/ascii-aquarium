/*!
 * vorfuehrung.js – automatische Vorführung für das ASCII-Aquarium
 * Blendet langsam durch eine Reihe fester Einstellungen. Nutzt nur die Schnittstelle von core.js.
 *
 *   const v = new Vorfuehrung(aquarium);
 *   v.starten();            // läuft im Kreis, v.beenden() stellt die alten Einstellungen wieder her
 *   v.schritt(1 / 30);      // oder Bild für Bild, z. B. für eine Aufnahme
 *
 * (c) 2026 Jan Overwaul – MIT
 */
(function (global) {
	'use strict';

	const GRUND = {
		modus: 'unterhaltung', lebenstempo: 1, algen: 1, besatz: 1, tempo: 1, leuchten: .5, raster: false,
		tagmodus: 'manuell', stunde: 13, lampe: true, lampeHell: 1, lampeX: .3, lampeBreite: .55, lampeFarbe: '#ffe2b0',
		wasser: 'klar', truebung: .35, stroemung: .5, blasen: .5, raeuber: false, werkzeug: 'streicheln'
	};

	/*
	 * Die Szenen stehen bei den Lebenswelten (welten/*.js), gezeigt wird eine Welt nach der anderen.
	 *   dauer       in Sekunden, blende = Zeit für den Übergang am Anfang der Szene
	 *   ein         Optionen der Szene, alles andere kommt aus GRUND; stunde läuft über eine Runde nur vorwärts
	 *   ereignisse  [Sekunde in der Szene, Funktion(aquarium)]
	 *   wischen     [von, bis] in Sekunden: Scheibe putzen
	 *   lang        andere Werte für ruhige Durchläufe; ein darf hier eine Funktion des Zeitfaktors sein
	 */
	const szenen = () => Object.values(Aquarium.WELTEN).flatMap(w => w.szenen.map(z => Object.assign({ welt: w.id }, z)));
	const dehnen = (z, k) => Object.assign({}, z, { dauer: z.dauer * k, blende: z.blende * k, ereignisse: (z.ereignisse || []).map(([s, f]) => [s * k, f]), wischen: z.wischen && z.wischen.map(s => s * k) });
	const summe = l => l.reduce((s, z) => s + z.dauer, 0);

	/*
	 * Szenen für eine Wunschlänge in Sekunden. Bis 3 Minuten die kurze Fassung, darüber ruhige
	 * Durchläufe von etwa 15 Minuten, auf Wunsch nur aus einer Welt. Licht und Farben wiederholen sich je Durchlauf, die Fische nie.
	 */
	function strecken(sekunden, welt) {
		const kurz = szenen().filter(z => !welt || z.welt === welt);
		if (sekunden <= 180) { const k = sekunden / summe(kurz); return kurz.map(z => dehnen(z, k)); }
		const lang = kurz.map(z => Object.assign({}, z, { ereignisse: [], wischen: undefined }, z.lang)), runden = Math.max(1, Math.round(sekunden / 900)), k = sekunden / runden / summe(lang);
		const runde = lang.map((z, i) => { const n = dehnen(z, k), e = z.lang && z.lang.ein; n.ein = Object.assign({}, kurz[i].ein, typeof e === 'function' ? e(k) : e); return n; });
		return Array.from({ length: runden }, () => runde).flat();
	}

	const weich = q => { q = Math.min(1, Math.max(0, q)); return q * q * (3 - 2 * q); };
	const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
	const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

	class Vorfuehrung {
		constructor(aquarium, liste = szenen()) {
			this.aq = aquarium; this.szenen = liste; this.laeuft = false; this.t = 0;
			this.dauer = summe(liste);
			this._tick = this._tick.bind(this);
		}

		/** auf den Anfang oder eine Sekunde t setzen, ohne die eigene Schleife zu starten */
		anfang(t = 0) {
			this.t = t; this.sprung = t > 0; this.nr = -1; this.zuletzt = {};
			this.stunde = this.aq.getOptionen().stunde;
			return this;
		}

		schritt(dt) {
			const a = this.aq;
			let t = this.t % this.dauer, nr = 0;
			while (t >= this.szenen[nr].dauer) t -= this.szenen[nr++].dauer;
			const z = this.szenen[nr];
			// beim Einstieg mitten in eine Szene nicht alles Verpasste auf einmal nachholen
			let seit = this.vt;
			if (nr !== this.nr) {
				this.nr = nr; this.vt = -1; seit = this.sprung ? t : -1; this.sprung = false;
				this.von = a.getOptionen(); this.von.stunde = this.stunde % 24;
				const w = Aquarium.WELTEN[z.welt] ? z.welt : this.von.welt;
				this.nach = Object.assign({}, GRUND, { welt: w, wasser: Aquarium.WELTEN[w].wasser }, z.ein);
				// die Uhr läuft immer vorwärts
				this.nach.stunde %= 24;
				while (this.nach.stunde < this.von.stunde - .01) this.nach.stunde += 24;
				const sofort = {};
				for (const k in this.nach) if (typeof this.nach[k] !== 'number' && k !== 'lampeFarbe' && this.nach[k] !== this.von[k]) sofort[k] = this.nach[k];
				if (sofort.welt) sofort.wasser = this.nach.wasser;
				sofort.lebenstempo = this.nach.lebenstempo; sofort.algen = this.nach.algen;
				a.setOptionen(sofort);
				a._melden('szene', { name: z.name });
			}
			const q = weich(t / z.blende);
			if (this.vt < z.blende) {
				const neu = {};
				for (const k in this.nach) {
					if (k === 'lebenstempo' || k === 'algen') continue;
					const u = this.von[k], n = this.nach[k];
					if (typeof n === 'number' && u !== n) neu[k] = u + (n - u) * q;
				}
				if (neu.stunde !== undefined) { this.stunde = neu.stunde; neu.stunde %= 24; }
				const f = rgb(this.von.lampeFarbe), g = rgb(this.nach.lampeFarbe);
				neu.lampeFarbe = hex(f.map((v, i) => v + (g[i] - v) * q));
				a.setOptionen(neu);
			}
			for (const [s, fn] of z.ereignisse || []) if (s > seit && s <= t) fn(a);
			if (z.wischen) this._wischen(t, z.wischen);
			this.vt = t;
			this.t += dt;
		}

		/** führt den Scheibenputzer in Bahnen von oben nach unten */
		_wischen(t, [von, bis]) {
			const a = this.aq, p = a.zeiger, q = (t - von) / (bis - von);
			if (q < 0 || q > 1) { if (this._hand) { this._hand = null; p.da = p.gedrueckt = false; a.setOptionen({ werkzeug: 'streicheln' }); } return; }
			const bahnen = Math.ceil((a.H - a.oben) / (a.ch * 2.7)), b = Math.min(bahnen - 1e-6, q * bahnen), n = Math.floor(b);
			const x = weich(b - n), ort = [(n % 2 ? 1 - x : x) * a.W, a.oben + (n + .5) * a.ch * 2.7];
			if (!this._hand) { a.setOptionen({ werkzeug: 'putzen' }); this._hand = ort; }
			a._wischen(this._hand[0], this._hand[1], ort[0], ort[1]);
			Object.assign(p, { x: ort[0], y: ort[1], da: true, gedrueckt: true, tempo: 0 });
			this._hand = ort;
		}

		starten() {
			if (this.laeuft) return this;
			this.vorher = this.aq.getOptionen();
			this.anfang(); this.laeuft = true; this._letzt = 0;
			this._raf = requestAnimationFrame(this._tick);
			this.aq._melden('vorfuehrung', { laeuft: true });
			return this;
		}
		_tick(jetzt) {
			if (!this.laeuft) return;
			const dt = Math.min(.05, (jetzt - (this._letzt || jetzt)) / 1000);
			this._letzt = jetzt;
			if (!this.aq.pause) this.schritt(dt);
			this._raf = requestAnimationFrame(this._tick);
		}
		beenden() {
			if (!this.laeuft) return this;
			this.laeuft = false; cancelAnimationFrame(this._raf);
			if (this._hand) { this._hand = null; this.aq.zeiger.da = this.aq.zeiger.gedrueckt = false; }
			this.aq.setOptionen(this.vorher);
			this.aq._melden('vorfuehrung', { laeuft: false });
			return this;
		}
	}
	Object.defineProperty(Vorfuehrung, 'SZENEN', { get: szenen });
	Vorfuehrung.strecken = strecken;
	global.Vorfuehrung = Vorfuehrung;
})(typeof window !== 'undefined' ? window : globalThis);
