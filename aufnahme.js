/*!
 * aufnahme.js – nimmt die Vorführung des ASCII-Aquariums als MP4 auf
 * WebCodecs nutzt dafür den Video-Encoder der Grafikkarte, sofern vorhanden.
 * (c) 2026 Jan Overwaul – MIT
 */
(function () {
	'use strict';
	const $ = id => document.getElementById(id), stand = t => { $('stand').textContent = t; };
	const uhr = s => { s = Math.max(0, Math.round(s)); return (s >= 3600 ? (s / 3600 | 0) + ':' : '') + String((s % 3600) / 60 | 0).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
	const luft = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
	let laeuft = false, stopp = false;

	async function einstellung(b, h, fps, mbit) {
		const basis = { codec: fps > 30 ? 'avc1.640034' : 'avc1.640033', width: b, height: h, framerate: fps, bitrate: Math.round(b * h * fps * .06 * mbit), bitrateMode: 'variable', latencyMode: 'quality', avc: { format: 'avc' } };
		for (const art of ['prefer-hardware', 'no-preference']) {
			const c = Object.assign({}, basis, { hardwareAcceleration: art });
			try { if ((await VideoEncoder.isConfigSupported(c)).supported) return [c, art === 'prefer-hardware']; } catch (e) { /* nächste Stufe */ }
		}
		return [null];
	}

	/** Ziel: Datei auf der Platte, ersatzweise alles im Speicher und am Ende ein Download */
	async function ziel(name) {
		if (window.showSaveFilePicker) {
			const datei = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: 'MP4-Video', accept: { 'video/mp4': ['.mp4'] } }] });
			const strom = await datei.createWritable();
			return { strom, ende: () => strom.close(), abbruch: () => strom.abort() };
		}
		const teile = new Map();
		return {
			strom: { write: async ({ position, data }) => { for (const [p, d] of teile) if (position > p && position < p + d.length) { d.set(data, position - p); return; } teile.set(position, data); } },
			ende: async () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([...teile].sort((x, y) => x[0] - y[0]).map(t => t[1]), { type: 'video/mp4' })); a.download = name; a.click(); },
			abbruch: async () => teile.clear()
		};
	}

	async function aufnehmen({ minuten, groesse, fps, mbit, speicher }) {
		const b = Math.round(groesse[0] * groesse[2] / 2) * 2, h = Math.round(groesse[1] * groesse[2] / 2) * 2, bilder = Math.max(1, Math.round(minuten * 60 * fps));
		if (!window.VideoEncoder) throw new Error('Dieser Browser kann keine Videos kodieren. Bitte ein aktuelles Chrome oder Edge verwenden.');
		const [cfg, gpu] = await einstellung(b, h, fps, mbit);
		if (!cfg) throw new Error('Diese Auflösung kann der Video-Encoder hier nicht. Bitte eine kleinere wählen.');
		const canvas = $('becken');
		const aq = window.aquarium = new Aquarium(canvas, { groesse, modus: 'unterhaltung', tagmodus: 'manuell', stunde: 6.4, lampeHell: .3, lampeX: .18, gefuehle: true });
		// das Becken läuft sich ein, bevor das erste Bild entsteht
		for (let i = 0; i < 900; i++) { aq._zeit(1 / 30); aq._schritt(1 / 30); }
		const v = new Vorfuehrung(aq, Vorfuehrung.strecken(minuten * 60)).anfang();
		const mp4 = new Mp4Schreiber(speicher.strom, { breite: b, hoehe: h, fps });
		let fehler = null;
		const enc = new VideoEncoder({ output: (c, m) => mp4.bild(c, m), error: e => { fehler = e; } });
		enc.configure(cfg);
		const t0 = performance.now(); let zuletzt = 0, i = 0;
		try {
			for (; i < bilder && !stopp; i++) {
				if (fehler) throw fehler;
				v.schritt(1 / fps);
				aq.bild(1 / fps);
				const f = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
				enc.encode(f, { keyFrame: i % (fps * 2) === 0 });
				f.close();
				while (enc.encodeQueueSize > 6 && !fehler) await new Promise(r => { const z = setTimeout(r, 200); enc.addEventListener('dequeue', () => { clearTimeout(z); r(); }, { once: true }); });
				const jetzt = performance.now();
				if (jetzt - zuletzt > 250) {
					zuletzt = jetzt;
					const s = (jetzt - t0) / 1000, tempo = (i + 1) / s;
					$('balken').firstElementChild.style.width = (i + 1) / bilder * 100 + '%';
					stand(`${uhr(i / fps)} von ${uhr(bilder / fps)} fertig, noch etwa ${uhr((bilder - i) / tempo)}\n${tempo.toFixed(0)} Bilder je Sekunde (${(tempo / fps).toFixed(1)}-fache Echtzeit), ${(mp4.pos / 1e6).toFixed(0)} MB, Encoder: ${gpu ? 'Grafikkarte' : 'Prozessor'}`);
					await mp4.kette;
				}
				if (i % 4 === 3) await luft();
			}
			await enc.flush();
			if (fehler) throw fehler;
			const n = await mp4.fertig();
			await speicher.ende();
			return { bilder: i, bytes: n, sekunden: (performance.now() - t0) / 1000, gpu };
		} finally { if (enc.state !== 'closed') enc.close(); aq.destroy(); }
	}
	window.aufnehmen = aufnehmen;

	$('f').addEventListener('submit', async e => {
		e.preventDefault();
		if (laeuft) return;
		const minuten = Math.min(180, Math.max(.1, parseFloat($('minuten').value) || 1)), fps = +$('fps').value, groesse = $('aufl').value.split(',').map(Number);
		const h = Math.round(groesse[1] * groesse[2]);
		let speicher, sperre;
		try { speicher = await ziel(`ASCII-Aquarium-${h === 2160 ? '4K' : h + 'p'}-${String(Math.round(minuten * 10) / 10).replace('.', '-')}min.mp4`); } catch (_) { stand('Keine Datei gewählt, nichts aufgenommen.'); return; }
		laeuft = true; stopp = false; $('start').disabled = true; $('stopp').disabled = false;
		for (const x of ['minuten', 'aufl', 'fps', 'mbit']) $(x).disabled = true;
		try { sperre = await navigator.wakeLock.request('screen'); } catch (_) { /* Bildschirm darf dann ausgehen */ }
		try {
			stand('Becken wird eingerichtet …');
			const r = await aufnehmen({ minuten, groesse, fps, mbit: +$('mbit').value, speicher });
			$('balken').firstElementChild.style.width = '100%';
			stand(`Fertig: ${uhr(r.bilder / fps)} Video, ${(r.bytes / 1e6).toFixed(0)} MB, gerechnet in ${uhr(r.sekunden)}.`);
		} catch (err) {
			try { await speicher.abbruch(); } catch (_) { /* schon zu */ }
			stand('Aufnahme abgebrochen: ' + err.message);
		}
		if (sperre) sperre.release().catch(() => {});
		laeuft = false; $('start').disabled = false; $('stopp').disabled = true;
		for (const x of ['minuten', 'aufl', 'fps', 'mbit']) $(x).disabled = false;
	});
	$('stopp').onclick = () => { stopp = true; stand('Wird abgeschlossen …'); };
	addEventListener('beforeunload', e => { if (laeuft) e.preventDefault(); });
})();
