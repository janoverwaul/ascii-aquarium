/*!
 * verbund.js – verbindet mehrere ASCII-Aquarien in getrennten Fenstern zu einem großen
 * Fische schwimmen durch die offene Seite ins Nachbarbecken. Läuft über BroadcastChannel,
 * also nur zwischen Fenstern desselben Browsers und derselben Adresse, ohne Server.
 *
 *   const vb = new Verbund(aquarium);              // Reihenfolge nach Lage der Fenster
 *   const vb = new Verbund(aquarium, { platz: 1 }); // oder fest: 0 = ganz links
 *   vb.takt();                                      // einmal je Bild aufrufen
 *
 * (c) 2026 Jan Overwaul – MIT
 */
(function (global) {
	'use strict';

	const MELDEN = 500, STILLE = 2500;
	// was ein Fisch beim Wechsel mitnimmt; Ort und Tiefe werden umgerechnet
	const GEPAECK = ['art', 'pal', 'ph', 'z', 'gz', 'vx', 'vy', 'hunger', 'angst', 'vertrauen', 'fremd', 'versteck', 'puff', 'satt', 'eigen', 'gross', 'seite', 'dreh'];

	class Verbund {
		constructor(aquarium, { platz = null, kanal = 'ascii-aquarium' } = {}) {
			this.aq = aquarium; this.platz = platz;
			this.id = Math.random().toString(36).slice(2);
			this.offen = { links: false, rechts: false };
			this.andere = new Map();
			this.fehlt = {}; this._geduld = {};
			this._zuletzt = 0;
			this._weg = () => this._senden({ typ: 'ende' });
			try {
				this.kanal = new BroadcastChannel(kanal);
				this.kanal.onmessage = e => this._post(e.data);
			} catch (e) { this.kanal = null; }
			addEventListener('pagehide', this._weg);
			aquarium.verbund = this;
		}

		_ort() { return this.platz !== null ? this.platz : global.screenX || 0; }
		_senden(m) { if (this.kanal) this.kanal.postMessage(Object.assign(m, { von: this.id })); }

		/** meldet sich regelmäßig bei den anderen und prüft, welche Seiten offen sind */
		takt(jetzt = performance.now()) {
			if (jetzt - this._zuletzt < MELDEN) return;
			this._zuletzt = jetzt;
			if (this._welt !== this.aq.o.welt) { this._welt = this.aq.o.welt; this.fehlt = {}; this._geduld = {}; }
			this._melden();
			for (const [id, b] of this.andere) if (jetzt - b.zeit > STILLE) this.andere.delete(id);
			this._tore();
			this._auszug();
		}

		_melden() {
			const a = this.aq, soll = a._sollAlle(), summe = Object.values(soll).reduce((s, n) => s + n, 0);
			const da = a.fische.filter(f => !f.geht).length;
			this.voll = da > summe * 1.2 + 2; this.eng = da > summe * 1.08;
			this._senden({ typ: 'da', ort: this._ort(), modus: a.o.modus, welt: a.o.welt, voll: this.voll, fehlt: this.fehlt });
		}

		/** Nachbarn sind die nächsten Becken in der Reihenfolge von links nach rechts */
		_tore() {
			const ich = { id: this.id, ort: this._ort() };
			const reihe = [ich, ...this.andere.values()].sort((p, q) => p.ort - q.ort || (p.id < q.id ? -1 : 1)), n = reihe.indexOf(ich);
			this.links = reihe[n - 1] || null; this.rechts = reihe[n + 1] || null; this.nummer = n;
			// im Pflegemodus rechnet jedes Becken seine Räuber und Beute selbst, dann bleibt zu
			const auf = b => !!b && !b.voll && b.welt === this.aq.o.welt && b.modus !== 'pflege' && this.aq.o.modus !== 'pflege';
			this.offen.links = auf(this.links); this.offen.rechts = auf(this.rechts);
		}

		/** wird es eng, macht sich ab und zu eine Art auf den Weg zum Nachbarn */
		_auszug() {
			const { links, rechts } = this.offen;
			if (!this.eng || !links && !rechts || Math.random() > .2) return;
			const seite = links && (!rechts || Math.random() < .5) ? -1 : 1;
			const wer = this.aq.fische.filter(f => !f.geht && !f.a.scheibe && !f.a.revier && !f.a.qualle && !f.a.wohnt && !f.a.boden && !f.a.hoehle), eine = wer[Math.random() * wer.length | 0];
			if (eine) for (const f of wer) if (f === eine || f.art === eine.art && f.a.schwarm > .3) { f.wx = seite; f.wT = 10; }
		}

		_post(m) {
			if (m.typ === 'da') {
				const neu = !this.andere.has(m.von);
				this.andere.set(m.von, Object.assign(m, { id: m.von, zeit: performance.now() }));
				if (neu) { this._melden(); this._tore(); }
			} else if (m.typ === 'ende') { this.andere.delete(m.von); this._tore(); }
			else if (m.an !== this.id) return;
			else if (m.typ === 'fisch') this._ankunft(m);
			else if (m.typ === 'gast') { const g = this.aq.gast(m.art, m.seite, m.tief); if (g) { g.pal = m.pal; g.ph = m.ph; } }
		}

		/** schickt einen Fisch auf die andere Seite: -1 = links, 1 = rechts */
		hinueber(f, seite) {
			const a = this.aq, ziel = seite < 0 ? this.links : this.rechts, h = a.unten - a.oben, fisch = {};
			for (const k of GEPAECK) if (f[k] !== undefined) fisch[k] = f[k];
			fisch.tief = (f.y - a.oben) / h; fisch.zielTief = (f.wy - a.oben) / h;
			this._senden({ typ: 'fisch', an: ziel.id, seite, fisch });
			f.weg = true;
			// der Schwarm folgt
			if (f.a.schwarm > .3) for (const g of a.fische) if (g !== f && g.art === f.art && Math.hypot(g.x - f.x, g.y - f.y) < 300) { g.wx = seite; g.wT = 3 + Math.random() * 3; }
			a._melden('hinueber', { art: f.art, seite });
		}

		/** ein Gast wie der Wal zieht im Nachbarbecken weiter, sobald seine Nase den Rand erreicht */
		gastWeiter(g) {
			const ziel = g.r < 0 ? this.links : this.rechts;
			if (ziel && ziel.welt === this.aq.o.welt) this._senden({ typ: 'gast', an: ziel.id, art: g.art, seite: g.r, tief: g.tief, pal: g.pal, ph: g.ph });
		}

		_ankunft({ seite, fisch }) {
			const a = this.aq, h = a.unten - a.oben;
			if (!global.AquariumArten.FISCHE[fisch.art]) return;
			const f = a._neu(fisch.art, true, 0, a.oben + fisch.tief * h);
			for (const k of GEPAECK) if (fisch[k] !== undefined) f[k] = fisch[k];
			const hb = f.a.fig.b * a.cw * f.z / 2;
			f.x = seite > 0 ? -hb - 5 : a.W + hb + 5;
			f.wy = a.oben + fisch.zielTief * h; f.wx = seite; f.wT = 4 + Math.random() * 4;
			// kam er mitten in einem Szenenwechsel an, zieht er gleich weiter
			if (f.a.welt !== a.o.welt) f.geht = f.eilig = true;
			a.fische.sort((p, q) => p.z - q.z);
			a._melden('ankunft', { art: f.art, seite });
		}

		/*
		 * Bestand über alle Becken: fehlt = Soll minus Ist in diesem Becken. Nur wenn die Summe nicht
		 * stimmt, und das einige Male nacheinander, gleicht das Becken mit der größten Abweichung aus.
		 */
		ausgleich(art, fehlt) {
			this.fehlt[art] = fehlt;
			if (!this.andere.size || this.aq.o.modus === 'pflege') return fehlt;
			let summe = fehlt, dran = fehlt !== 0;
			for (const b of this.andere.values()) {
				if (b.welt !== this.aq.o.welt) continue;
				const n = (b.fehlt && b.fehlt[art]) || 0;
				summe += n;
				if (n * fehlt > 0 && (Math.abs(n) > Math.abs(fehlt) || n === fehlt && b.id < this.id)) dran = false;
			}
			if (!dran || summe * fehlt <= 0) { this._geduld[art] = 0; return 0; }
			this._geduld[art] = (this._geduld[art] || 0) + 1;
			return this._geduld[art] < 5 ? 0 : Math.sign(summe) * Math.min(Math.abs(summe), Math.abs(fehlt));
		}

		beenden() {
			this._weg(); removeEventListener('pagehide', this._weg);
			if (this.kanal) this.kanal.close();
			if (this.aq.verbund === this) this.aq.verbund = null;
		}
	}
	global.Verbund = Verbund;
})(typeof window !== 'undefined' ? window : globalThis);
