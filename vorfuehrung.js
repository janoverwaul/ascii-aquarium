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
	 * dauer in Sekunden, blende = Zeit für den Übergang am Anfang der Szene.
	 * ereignisse: [Sekunde in der Szene, Funktion(aquarium)]
	 */
	const SZENEN = [
		{ name: 'Morgen', dauer: 11, blende: 7, ein: { stunde: 8.6, lampeHell: .5, lampeX: .22 } },
		{ name: 'Mittag', dauer: 12, blende: 5, ein: { stunde: 13, lampeHell: .9, lampeX: .34 }, ereignisse: [[1, a => a.einsetzen('guppy', a.W * .45)], [4, a => a.fuettern(a.W * .6, a.oben, 9)], [6, a => a.fuettern(a.W * .4, a.oben, 9)]] },
		{ name: 'Riff', dauer: 13, blende: 5, ein: { wasser: 'riff', stroemung: 1, blasen: .9, lampeFarbe: '#ffd0f0', lampeX: .62, lampeBreite: .8, raeuber: true } },
		{ name: 'Abend', dauer: 12, blende: 6, ein: { wasser: 'riff', stunde: 18.9, lampeFarbe: '#ff9a50', lampeHell: 1.3, lampeX: .74, lampeBreite: .7, raeuber: true } },
		{ name: 'Nacht', dauer: 15, blende: 6, ein: { stunde: 23, lampeFarbe: '#7a86ff', lampeHell: .55, lampeX: .5, lampeBreite: .9, stroemung: .3, blasen: .3, leuchten: .75 } },
		{ name: 'Schwarzwasser', dauer: 13, blende: 6, ein: { wasser: 'schwarzwasser', stunde: 32.5, lampeX: .36, lampeHell: 1.2, lampeBreite: .7, truebung: .55 } },
		{
			name: 'Pflege', dauer: 27, blende: 4, ein: { modus: 'pflege', lebenstempo: 2.5, algen: 8, stunde: 37, lampeX: .5, lampeHell: 1.2, lampeBreite: .9 },
			ereignisse: [[17, a => a.setOptionen({ algen: 0, lebenstempo: 1 })]], wischen: [17.5, 26]
		},
		{ name: 'Grüner Monitor', dauer: 11, blende: 4, ein: { wasser: 'monitor', stunde: 37, leuchten: .7, lampeX: .66 } },
		{ name: 'Ausklang', dauer: 10, blende: 6, ein: { stunde: 30, lampeHell: .5, lampeX: .22 } }
	];

	const weich = q => { q = Math.min(1, Math.max(0, q)); return q * q * (3 - 2 * q); };
	const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
	const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

	class Vorfuehrung {
		constructor(aquarium, szenen = SZENEN) {
			this.aq = aquarium; this.szenen = szenen; this.laeuft = false; this.t = 0;
			this.dauer = szenen.reduce((s, z) => s + z.dauer, 0);
			this._tick = this._tick.bind(this);
		}

		/** auf den Anfang setzen, ohne die eigene Schleife zu starten */
		anfang() {
			this.t = 0; this.nr = -1; this.zuletzt = {};
			this.stunde = this.aq.getOptionen().stunde;
			return this;
		}

		schritt(dt) {
			const a = this.aq;
			let t = this.t % this.dauer, nr = 0;
			while (t >= this.szenen[nr].dauer) t -= this.szenen[nr++].dauer;
			const z = this.szenen[nr];
			if (nr !== this.nr) {
				this.nr = nr; this.vt = -1;
				this.von = a.getOptionen(); this.von.stunde = this.stunde % 24;
				this.nach = Object.assign({}, GRUND, z.ein);
				// die Uhr läuft immer vorwärts
				this.nach.stunde %= 24;
				while (this.nach.stunde < this.von.stunde - .01) this.nach.stunde += 24;
				const sofort = {};
				for (const k in this.nach) if (typeof this.nach[k] !== 'number' && k !== 'lampeFarbe' && this.nach[k] !== this.von[k]) sofort[k] = this.nach[k];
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
			for (const [s, fn] of z.ereignisse || []) if (s > this.vt && s <= t) fn(a);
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
	Vorfuehrung.SZENEN = SZENEN;
	global.Vorfuehrung = Vorfuehrung;
})(typeof window !== 'undefined' ? window : globalThis);
