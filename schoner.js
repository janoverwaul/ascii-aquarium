/*!
 * schoner.js – Bildschirmschoner: Aquarium ohne Bedienung, Szenen wechseln von selbst
 *
 * Einstellungen stehen in der Adresse:
 *   becken=getrennt|verbund   jedes Fenster für sich, oder Fische schwimmen zwischen den Fenstern
 *   platz=0                   Reihenfolge im Verbund, 0 = ganz links; ohne Angabe nach Lage der Fenster
 *   licht=szenen|uhr          wechselnde Szenen, oder Tageslicht nach der Uhr
 *   welt=riff                 immer diese Lebenswelt statt aller im Wechsel (suesswasser, riff, tiefsee)
 *   bilder=30                 höchstens so viele Bilder je Sekunde (10 bis 144)
 *
 * (c) 2026 Jan Overwaul – MIT
 */
(function () {
	'use strict';

	const q = new URLSearchParams(location.search);
	const zahl = (name, sonst, min, max) => { const n = parseFloat(q.get(name)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : sonst; };
	const verbunden = q.get('becken') === 'verbund', nachUhr = q.get('licht') === 'uhr';
	const bilder = zahl('bilder', 30, 10, 144), platz = q.has('platz') ? zahl('platz', 0, 0, 99) : null;

	const welt = Aquarium.WELTEN[q.get('welt')] ? q.get('welt') : null;

	const canvas = document.getElementById('becken');
	const aq = new Aquarium(canvas, { versatz: 1 + Math.floor(Math.random() * 9000), tagmodus: nachUhr ? 'uhr' : 'manuell', welt: welt || 'suesswasser' });
	const vb = verbunden ? new Verbund(aq, { platz }) : null;
	const vf = nachUhr ? null : new Vorfuehrung(aq, Vorfuehrung.strecken(900, welt));

	// Verbundene Becken zeigen dieselbe Szene, deshalb gibt die Uhr den Takt vor. Sonst Start mit irgendeiner Szene.
	const uhr = () => Date.now() / 1000 % vf.dauer;
	if (vf) {
		let start = 0;
		for (let n = Math.floor(Math.random() * vf.szenen.length); n--;) start += vf.szenen[n].dauer;
		vf.anfang(vb ? uhr() : start + .01);
	}
	// Über Nacht soll sich nichts ansammeln
	aq.on('szene', e => { if (e.name === vf.szenen[0].name) { aq.setOptionen({ extra: {} }); aq.dinge = aq.dinge.slice(-1); } });

	let letzt = 0, futter = 40;
	/** rechnet und zeichnet ein Bild */
	function bild(dt) {
		if (vf) { if (vb) vf.t = uhr(); vf.schritt(dt); }
		else if ((futter -= dt) < 0) { futter = 90 + Math.random() * 150; aq.fuettern(undefined, undefined, 9); }
		if (vb) vb.takt();
		aq.bild(dt);
	}
	function takt(jetzt) {
		requestAnimationFrame(takt);
		const dt = (jetzt - letzt) / 1000;
		// etwas Spielraum, sonst fällt bei 60 Hz jedes zweite 30er-Bild aus
		if (dt < 1 / bilder - .004) return;
		letzt = jetzt;
		bild(Math.min(.1, dt));
	}
	requestAnimationFrame(t => { letzt = t; takt(t); });

	/* Im Browser: Klick = Vollbild, Esc = zurück. Als Windows-Programm beendet das Programm den Schoner selbst. */
	if (!(window.chrome && window.chrome.webview)) {
		const h = document.getElementById('hinweis');
		h.textContent = 'Klick: Vollbild. Esc: zurück zum Aquarium.';
		h.classList.add('an'); setTimeout(() => h.classList.remove('an'), 4000);
		addEventListener('click', () => {
			const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
			if (p) p.catch(() => {});
		});
		addEventListener('keydown', e => { if (e.key === 'Escape') location.href = 'index.html'; });
	}

	window.schoner = { aq, vf, vb, bild };
})();
