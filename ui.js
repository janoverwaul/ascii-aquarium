/*!
 * ui.js – Bedienleisten, Tastatur und Dialoge des ASCII-Aquariums
 * Alles läuft über die öffentliche Schnittstelle von core.js.
 * (c) 2026 Jan Overwaul – MIT
 */
(function () {
	'use strict';

	const $ = id => document.getElementById(id);
	const SPEICHER = 'ascii-aquarium';
	const lesen = () => { try { return JSON.parse(localStorage.getItem(SPEICHER)) || {}; } catch (e) { return {}; } };
	const schreiben = () => { try { localStorage.setItem(SPEICHER, JSON.stringify({ optionen: vf.laeuft ? vf.vorher : aq.getOptionen(), offen, menue })); } catch (e) { /* ohne Speicher geht es auch */ } };

	const alt = lesen();
	const start = Object.assign({}, matchMedia('(prefers-reduced-motion: reduce)').matches ? { tempo: .4, stroemung: .15 } : {}, alt.optionen);
	for (const k in start) if (!(k in Aquarium.STANDARD)) delete start[k];
	const aq = window.aquarium = new Aquarium($('becken'), start);
	const vf = new Vorfuehrung(aq);
	$('version').textContent = Aquarium.version;

	const pz = v => Math.round(v * 100) + ' %';
	const uhr = v => { const m = Math.round(v * 60) % 1440; return String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
	const { WELTEN, FISCHE, FREMDKOERPER } = AquariumArten;

	/** baut den Impressum-Dialog aus impressum.js, sofern die Datei vorhanden ist */
	function impressum() {
		const d = window.AQUARIUM_IMPRESSUM;
		if (!d || !Array.isArray(d.zeilen)) return false;
		if ($('impressum')) return true;
		const dlg = document.createElement('dialog'), kopf = document.createElement('header'), h = document.createElement('h2'), zu = document.createElement('button'), p = document.createElement('p');
		dlg.id = 'impressum'; h.id = 'imp-t'; h.textContent = 'Impressum'; dlg.setAttribute('aria-labelledby', 'imp-t');
		zu.type = 'button'; zu.dataset.zu = ''; zu.textContent = '[x]'; zu.setAttribute('aria-label', 'Schließen');
		for (const z of d.zeilen) p.append(z, document.createElement('br'));
		if (d.mail) { const a = document.createElement('a'); a.href = 'mailto:' + d.mail; a.textContent = d.mail; p.append(a); }
		kopf.append(h, zu); dlg.append(kopf, p); document.body.append(dlg);
		return true;
	}

	/* ---------- Beschreibung der Leisten ---------- */

	const LEISTEN = {
		interaktion: { titel: 'Interaktion', zeichen: '<3', taste: 'w' },
		modus: {
			titel: 'Modus', zeichen: '<>', taste: 'b', teile: [
				['modus'],
				['nurPflege',
					['verlauf'],
					['regler', 'lebenstempo', 'Lebenstempo', .1, v => v.toFixed(1).replace('.', ',') + '×'],
					['regler', 'vermehrung', 'Vermehrung der Beute', .1, pz],
					['regler', 'raeuberhunger', 'Vermehrung der Räuber', .1, pz],
					['regler', 'algen', 'Algenwuchs', .1, pz],
					['knoepfe', [['Scheibe putzen', () => werkzeug('putzen')], ['Alles sauber', () => aq.scheibePutzen()]]]]
			]
		},
		umgebung: {
			titel: 'Umgebung', zeichen: '~~', taste: 'u', teile: [
				['wahl', 'welt', 'Lebenswelt', Object.fromEntries(Object.values(WELTEN).map(w => [w.id, w.name]))],
				['wahl', 'tagmodus', 'Tageslicht', { manuell: 'von Hand', uhr: 'nach Uhrzeit', zyklus: 'Zeitraffer' }],
				['regler', 'stunde', 'Tageszeit', .25, uhr],
				['schalter', 'lampe', 'Lampe'],
				['regler', 'lampeHell', 'Lampenhelligkeit', .05, pz],
				['regler', 'lampeBreite', 'Lichtkegel', .05, pz],
				['farbe', 'lampeFarbe', 'Lampenfarbe'],
				['wahl', 'wasser', 'Wasser', { klar: 'Klar', riff: 'Türkis', schwarzwasser: 'Schwarzwasser', tiefsee: 'Tiefsee', monitor: 'Grüner Monitor' }],
				['regler', 'truebung', 'Trübung', .05, pz],
				['regler', 'stroemung', 'Strömung', .05, pz],
				['regler', 'blasen', 'Luftblasen', .05, pz],
				['regler', 'bewuchs', 'Bewuchs', .05, pz],
				['regler', 'wachstum', 'Wachstum', 1, v => v + '×'],
				['regler', 'deko', 'Steine und Deko', .05, pz],
				['knoepfe', [['Zurückschneiden', () => aq.zurueckschneiden()]]]
			]
		},
		sozial: {
			titel: 'Sozialverhalten', zeichen: '>>', taste: 'v', teile: [
				['regler', 'zusammenhalt', 'Zusammenhalt', .1, pz],
				['regler', 'ausrichtung', 'Gleiche Richtung', .1, pz],
				['regler', 'abstand', 'Abstand', .1, pz],
				['regler', 'scheu', 'Scheu', .1, pz],
				['regler', 'neugier', 'Neugier', .1, pz],
				['regler', 'revier', 'Revierverhalten', .1, pz],
				['regler', 'eingewoehnung', 'Eingewöhnung', 5, v => v + ' s'],
				['schalter', 'raeuber', 'Raubfisch im Becken'],
				['knoepfe', [['Neuling einsetzen', () => neuling()]]]
			]
		},
		allgemein: {
			titel: 'Allgemein', zeichen: '::', taste: 'g', teile: [
				['zahl'],
				['regler', 'besatz', 'Besatz', .1, pz],
				['regler', 'tempo', 'Tempo', .1, pz],
				['regler', 'zeichen', 'Zeichengröße', 1, v => v < 8 ? 'automatisch' : v + ' px'],
				['regler', 'leuchten', 'Leuchten', .05, pz],
				['schalter', 'raster', 'Fische im Raster'],
				['schalter', 'gefuehle', 'Gefühle anzeigen'],
				['knoepfe', [['Pause', () => aq.pausieren()], ['Vollbild', vollbild], ['Vorführung', () => vorfuehren()], ['Bildschirmschoner', schoner], ['Zurücksetzen', zuruecksetzen], ['Tastatur', () => $('hilfe').showModal()], ['Quellen', () => $('quellen').showModal()], ...(impressum() ? [['Impressum', () => $('impressum').showModal()]] : [])]]
			]
		}
	};

	const WERKZEUG = {
		streicheln: ['Streicheln', '\\,,,/', 's', 'Langsam über einen Fisch fahren. Wer Vertrauen fasst, kommt von selbst.'],
		fuettern: ['Füttern', '\\.:./', 'f', 'Klicken oder ziehen streut Futter ein.'],
		klopfen: ['Klopfen', '[!]', 'k', 'Klick an die Scheibe schickt eine Druckwelle los.'],
		jagen: ['Jagen', '>:E', 'j', 'Fische fliehen vor dem Zeiger und verlieren Vertrauen.'],
		locken: ['Locken', '((o))', 'l', 'Fische sammeln sich am Zeiger, gedrückt halten lockt stärker.'],
		einwerfen: ['Einwerfen', '(_:)', 'e', 'Klick wirft einen Gegenstand ein. Erst Schreck, dann Neugier.'],
		kescher: ['Kescher', '\\###/', 'x', 'Klick nimmt einen Fisch oder Gegenstand heraus.'],
		putzen: ['Putzen', '[===]', 'z', 'Mit gedrückter Taste über die Scheibe ziehen, um Algen abzuwischen.']
	};

	/* ---------- Leisten bauen ---------- */

	const MODUS = {
		unterhaltung: 'Pflegt sich selbst: Besatz passt zum Fenster, Pflanzen wachsen langsam und werden gestutzt. Keiner jagt, stirbt oder vermehrt sich.',
		pflege: 'Räuber und Beute schwanken nach Lotka-Volterra, Pflanzen welken und treiben neu aus, Algen überziehen die Scheibe.'
	};
	/** Verlauf als Textkurve: o = Beute, X = Räuber, jede auf ihr eigenes Maximum bezogen */
	function diagramm(v) {
		const B = 33, H = 7, w = v.slice(-B * 2).filter((_, i, a) => (a.length - 1 - i) % 2 === 0), feld = Array.from({ length: H }, () => Array(B).fill(' '));
		for (const [s, z] of [[0, 'o'], [1, '<b>X</b>']]) {
			const max = Math.max(...w.map(p => p[s]), 1e-6) * 1.05;
			w.forEach((p, x) => { feld[H - 1 - Math.min(H - 1, p[s] / max * H | 0)][x] = z; });
		}
		return feld.map(z => '|' + z.join('')).join('\n') + '\n+' + '-'.repeat(B);
	}

	const el = (name, eig = {}, ...kinder) => { const e = Object.assign(document.createElement(name), eig); e.append(...kinder); return e; };
	const abgleich = [];
	// was man einsetzen kann: alles außer Tieren, die in einer Höhle wohnen
	const arten = () => Object.entries(aq.welt.tiere).filter(([, a]) => !a.hoehle), raubfisch = () => Object.keys(aq.welt.tiere).find(k => FISCHE[k].raeuber);
	let art = arten()[0][0];

	function teil([typ, k, titel, extra, format]) {
		if (typ === 'zahl') {
			const p = el('p', { className: 'zahl' });
			const zeig = () => { p.textContent = `${aq.fische.filter(f => !f.geht).length} Fische auf ${aq.cols} × ${aq.rows} Zeichen`; };
			aq.on('bestand', zeig); aq.on('groesse', zeig); zeig();
			return p;
		}
		if (typ === 'nurPflege') {
			const d = el('div', {}, ...[k, titel, extra, format, ...arguments[0].slice(5)].map(teil));
			abgleich.push(o => { d.hidden = o.modus !== 'pflege'; });
			return d;
		}
		if (typ === 'modus') {
			const text = el('p', { className: 'zahl' });
			const kn = [['unterhaltung', 'Unterhaltung'], ['pflege', 'Pflege']].map(([m, t]) => {
				const b = el('button', { type: 'button', textContent: t, onclick: () => aq.setOptionen({ modus: m }) });
				abgleich.push(o => b.setAttribute('aria-pressed', o.modus === m));
				return b;
			});
			abgleich.push(o => { text.textContent = MODUS[o.modus]; });
			return el('div', {}, el('div', { className: 'wahl2' }, ...kn), text);
		}
		if (typ === 'verlauf') {
			const kurve = el('pre', { className: 'verlauf', ariaHidden: 'true' }), zahl = el('p', { className: 'zahl' });
			const zeig = () => { if (aq.pop && !kurve.closest('[hidden]')) { kurve.innerHTML = diagramm(aq.verlauf); const n = r => aq.fische.filter(f => !f.geht && (r ? f.a.raeuber : f.a.beute)).length; zahl.textContent = `o ${n(0)} Beutefische, X ${n(1)} Räuber, Algen ${Math.round(aq.algenAnteil * 100)} %`; } };
			setInterval(zeig, 1000);
			return el('div', {}, kurve, zahl);
		}
		if (typ === 'knoepfe') return el('div', { className: 'knoepfe' }, ...k.map(([t, fn]) => {
			const b = el('button', { type: 'button', textContent: t, onclick: fn });
			if (t === 'Pause') aq.on('pause', e => { b.textContent = e.pause ? 'Weiter' : 'Pause'; });
			return b;
		}));
		const id = 'o-' + k;
		if (typ === 'regler') {
			const [min, max] = Aquarium.GRENZEN[k], out = el('output');
			const r = el('input', { type: 'range', id, min: k === 'zeichen' ? 7 : min, max, step: extra });
			r.oninput = () => { if (k === 'stunde') aq.setOptionen({ tagmodus: 'manuell' }); aq.setOptionen({ [k]: +r.value }); };
			abgleich.push(o => { const t = format(k === 'zeichen' ? o[k] : +o[k].toFixed(2)); if (document.activeElement !== r || +r.value !== o[k]) r.value = o[k]; if (out.textContent !== t) out.textContent = t; });
			return el('div', { className: 'regler' }, el('label', { htmlFor: id, textContent: titel }), out, r);
		}
		if (typ === 'schalter') {
			const i = el('i'), b = el('button', { type: 'button', className: 'zeile schalter', onclick: () => aq.setOptionen({ [k]: !aq.o[k] }) }, titel, i);
			abgleich.push(o => { if (k === 'raeuber') b.hidden = o.modus === 'pflege'; b.setAttribute('aria-pressed', o[k]); i.textContent = o[k] ? '[x] an' : '[ ] aus'; });
			return b;
		}
		const feld = typ === 'farbe' ? el('input', { type: 'color', id }) : el('select', { id }, ...Object.entries(extra).map(([v, t]) => el('option', { value: v, textContent: t })));
		feld.oninput = () => aq.setOptionen({ [k]: feld.value });
		abgleich.push(o => { feld.value = o[k]; });
		return el('div', { className: 'zeile' }, el('label', { htmlFor: id, textContent: titel }), feld);
	}

	function interaktion() {
		const leiste = el('div', { className: 'werkzeuge' }, ...Object.entries(WERKZEUG).map(([w, [t, z, taste]], i) => {
			const b = el('button', { type: 'button', title: `${t} (${i + 1} oder ${taste.toUpperCase()})`, onclick: () => werkzeug(w) }, el('b', { textContent: z, ariaHidden: 'true' }), el('span', {}, t + ' ', el('kbd', { textContent: i + 1 })));
			abgleich.push(o => b.setAttribute('aria-pressed', o.werkzeug === w));
			return b;
		}));
		const dinge = el('select', { ariaLabel: 'Gegenstand' }, ...Object.entries(FREMDKOERPER).map(([v, a]) => el('option', { value: v, textContent: a.name })));
		dinge.oninput = () => aq.setOptionen({ koerper: dinge.value, werkzeug: 'einwerfen' });
		const fische = el('select', { ariaLabel: 'Fischart' }, ...arten().map(([v, a]) => el('option', { value: v, textContent: a.name })));
		aq.on('welt', () => { art = arten()[0][0]; fische.replaceChildren(...arten().map(([v, a]) => el('option', { value: v, textContent: a.name }))); });
		fische.oninput = () => { art = fische.value; };
		abgleich.push(o => { dinge.value = o.koerper; });
		return [leiste, el('div', { className: 'unter' }, el('div', { className: 'zeile' }, 'Gegenstand', dinge), el('div', { className: 'zeile' }, fische, el('button', { type: 'button', textContent: 'Einsetzen', title: 'Fisch einsetzen (N)', onclick: () => neuling() })))];
	}

	const schmal = matchMedia('(max-width: 960px)');
	let menue = alt.menue !== false;
	let offen = Array.isArray(alt.offen) ? alt.offen.filter(l => LEISTEN[l]) : ['interaktion'];
	const kaesten = {}, knoepfe = {};

	for (const [name, L] of Object.entries(LEISTEN)) {
		const zu = el('button', { type: 'button', textContent: '[x]', ariaLabel: L.titel + ' schließen', onclick: () => umschalten(name) });
		kaesten[name] = el('section', { className: 'leiste', id: 'leiste-' + name, ariaLabel: L.titel },
			el('header', {}, el('h2', { textContent: L.titel }), zu),
			el('div', { className: 'inhalt' }, ...(L.teile ? L.teile.map(teil) : interaktion())));
		$(name === 'interaktion' ? 'werkzeugplatz' : 'leisten').append(kaesten[name]);
		knoepfe[name] = el('button', { type: 'button', title: `${L.titel} (${L.taste.toUpperCase()})`, onclick: () => umschalten(name) }, el('b', { textContent: L.zeichen, ariaHidden: 'true' }), name === 'sozial' ? 'Sozial' : L.titel);
		$('dockknoepfe').append(knoepfe[name]);
	}

	function zeigen() {
		if (schmal.matches && offen.length > 1) offen = offen.slice(-1);
		for (const n in kaesten) { const an = offen.includes(n); kaesten[n].hidden = !menue || !an; knoepfe[n].setAttribute('aria-pressed', an); }
		$('dockknoepfe').hidden = !menue;
		$('menue').setAttribute('aria-expanded', menue);
		schreiben();
	}
	function umschalten(name) {
		if (!menue) { menue = true; if (!offen.includes(name)) offen.push(name); }
		else offen = offen.includes(name) ? offen.filter(n => n !== name) : [...offen, name];
		zeigen();
	}
	function menueUm() { menue = !menue; zeigen(); }
	$('menue').onclick = menueUm;
	schmal.addEventListener('change', zeigen);

	let sp, bild;
	const gleichen = () => { const o = aq.o; for (const f of abgleich) f(o); };
	aq.on('optionen', () => {
		if (!bild) bild = requestAnimationFrame(() => { bild = 0; gleichen(); });
		clearTimeout(sp); sp = setTimeout(schreiben, 400);
	});
	// Tageszeit läuft bei Uhr und Zeitraffer von selbst weiter
	setInterval(() => { if (aq.o.tagmodus !== 'manuell') gleichen(); }, 500);

	/* ---------- Aktionen ---------- */

	let ht;
	function hinweis(text) { const h = $('hinweis'); h.textContent = text; h.classList.add('an'); clearTimeout(ht); ht = setTimeout(() => h.classList.remove('an'), 1700); }
	function werkzeug(w) { aq.setOptionen({ werkzeug: w }); hinweis(WERKZEUG[w][0] + ': ' + WERKZEUG[w][3]); }
	function neuling(a = art) { const gast = FISCHE[a].gast, da = aq.einsetzen(a); hinweis(FISCHE[a].name + (gast ? da ? ' zieht vorbei' : ' ist schon unterwegs' : ' eingesetzt')); }
	function weltWechseln() { const l = Object.keys(WELTEN); aq.setOptionen({ welt: l[(l.indexOf(aq.o.welt) + 1) % l.length] }); }
	aq.on('welt', e => { if (!vf.laeuft) hinweis('Lebenswelt: ' + e.name); });
	aq.on('modus', e => { if (vf.laeuft) return; hinweis(e.modus === 'pflege' ? 'Pflegemodus' : 'Unterhaltung'); if (e.modus === 'pflege' && !offen.includes('modus') && !schmal.matches && menue) { offen.push('modus'); zeigen(); } });
	function vorfuehren() {
		if (vf.laeuft) return vf.beenden();
		menue = false; zeigen(); vf.starten();
		hinweis('Vorführung läuft. A oder ein Klick ins Becken beendet sie.');
	}
	aq.on('vorfuehrung', e => { if (!e.laeuft) hinweis('Vorführung beendet'); });
	$('becken').addEventListener('pointerdown', () => vf.beenden(), true);
	function vollbild() {
		const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen ? document.documentElement.requestFullscreen() : Promise.reject();
		Promise.resolve(p).catch(() => hinweis('Vollbild ist hier nicht erlaubt'));
	}
	function schoner() { schreiben(); location.href = 'schoner.html'; }
	function zuruecksetzen() { aq.setOptionen(Object.assign({}, Aquarium.STANDARD, { extra: {} })); hinweis('Alles auf Anfang'); }
	function tagNacht() { const nacht = aq.tag < .5; aq.setOptionen({ tagmodus: 'manuell', stunde: nacht ? 13 : 23 }); hinweis(nacht ? 'Tag' : 'Nacht'); }
	function lampe() { aq.setOptionen({ lampe: !aq.o.lampe }); hinweis(aq.o.lampe ? 'Lampe an' : 'Lampe aus'); }
	function gegenstand() { const l = Object.keys(FREMDKOERPER), n = l[(l.indexOf(aq.o.koerper) + 1) % l.length]; aq.setOptionen({ koerper: n, werkzeug: 'einwerfen' }); hinweis('Einwerfen: ' + FREMDKOERPER[n].name); }

	/* ---------- Tastatur ---------- */

	const TASTEN = [
		['Interaktion', [
			...Object.entries(WERKZEUG).map(([w, [t, , k]], i) => [[String(i + 1), k], t, () => werkzeug(w)]),
			[[' '], 'Werkzeug am Zeiger ausführen', () => aq.ausfuehren()],
			[['o'], 'Gegenstand wechseln', gegenstand],
			[['n'], 'Neuen Fisch einsetzen', () => neuling()]
		]],
		['Becken', [
			[['t'], 'Tag / Nacht', tagNacht],
			[['d'], 'Lampe an / aus', lampe],
			[['i'], 'Lebenswelt wechseln', weltWechseln],
			[['r'], 'Raubfisch rein / raus', () => { const r = raubfisch(); if (!r) return; if (aq.o.modus === 'pflege') return neuling(r); aq.setOptionen({ raeuber: !aq.o.raeuber }); hinweis(FISCHE[r].name + (aq.o.raeuber ? ' kommt' : ' geht')); }],
			[['c'], 'Modus wechseln: Unterhaltung / Pflege', () => aq.setOptionen({ modus: aq.o.modus === 'pflege' ? 'unterhaltung' : 'pflege' })],
			[['a'], 'Vorführung: Szenen wechseln von selbst', () => vorfuehren()],
			[['y'], 'Bildschirmschoner öffnen, Esc führt zurück', schoner],
			[['p'], 'Pause', () => { aq.pausieren(); hinweis(aq.pause ? 'Pause' : 'Weiter'); }]
		]],
		['Leisten', [
			[['m'], 'Bedienung ein- / ausblenden', menueUm],
			...Object.entries(LEISTEN).map(([n, L]) => [[L.taste], L.titel, () => umschalten(n)]),
			[['h', '?'], 'Diese Übersicht', () => $('hilfe').showModal()]
		]]
	];
	const nachTaste = {};
	for (const [titel, liste] of TASTEN) {
		const dl = el('dl');
		for (const [tasten, text, fn] of liste) {
			for (const k of tasten) nachTaste[k] = fn;
			dl.append(el('dt', { textContent: tasten.map(k => k === ' ' ? 'Leertaste' : k.toUpperCase()).join(' / ') }), el('dd', { textContent: text }));
		}
		$('kuerzel').append(el('h3', { textContent: titel }), dl);
	}
	addEventListener('keydown', e => {
		if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
		const tag = e.target.tagName;
		if (tag === 'SELECT' || tag === 'INPUT' && e.target.type !== 'range') return;
		if (e.key === ' ' && tag === 'BUTTON') return;
		const fn = nachTaste[e.key.toLowerCase()];
		if (!fn || e.repeat && e.key !== ' ') return;
		e.preventDefault();
		fn();
	});
	// Nach einem Mausklick den Knopf loslassen, damit die Leertaste wieder dem Becken gehört
	$('bedienung').addEventListener('click', e => { if (e.detail && e.target.closest('button')) e.target.closest('button').blur(); });

	for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-zu]')) d.close(); });

	gleichen();
	zeigen();
})();
