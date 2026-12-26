/*!
 * mp4.js – schreibt H.264-Bilder aus WebCodecs fortlaufend in eine MP4-Datei, ohne Abhängigkeiten
 * Die Bilddaten gehen sofort auf die Platte, im Speicher bleibt nur das Inhaltsverzeichnis.
 * (c) 2026 Jan Overwaul – MIT
 */
(function (global) {
	'use strict';
	const u32 = v => [v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255], u16 = v => [v >> 8 & 255, v & 255];
	const u64 = v => [...u32(Math.floor(v / 4294967296)), ...u32(v % 4294967296)], txt = s => [...s].map(c => c.charCodeAt(0));
	const viele = (liste, fn) => { const teile = liste.map(fn), a = new Uint8Array(teile.reduce((s, t) => s + t.length, 0)); let p = 0; for (const t of teile) { a.set(t, p); p += t.length; } return a; };
	function box(name, ...teile) {
		const n = 8 + teile.reduce((s, t) => s + t.length, 0), a = new Uint8Array(n);
		a.set(u32(n)); a.set(txt(name), 4);
		let p = 8; for (const t of teile) { a.set(t, p); p += t.length; }
		return a;
	}
	const voll = (name, fl, ...t) => box(name, [0, ...u32(fl).slice(1)], ...t);
	const MATRIX = [...u32(65536), ...u32(0), ...u32(0), ...u32(0), ...u32(65536), ...u32(0), ...u32(0), ...u32(0), ...u32(1073741824)];

	class Mp4Schreiber {
		/** ziel braucht write({ type: 'write', position, data }) wie FileSystemWritableFileStream */
		constructor(ziel, { breite, hoehe, fps }) {
			Object.assign(this, { ziel, breite, hoehe, fps, groessen: [], schluessel: [], avcC: null });
			this.kopf = box('ftyp', txt('isom'), u32(512), txt('isomiso2avc1mp41'));
			this.start = this.kopf.length;
			this.pos = this.start + 16;
			this.kette = this._schreib(0, this.kopf).then(() => this._schreib(this.start, new Uint8Array([...u32(1), ...txt('mdat'), ...u64(0)])));
		}
		_schreib(position, data) { return this.ziel.write({ type: 'write', position, data }); }

		bild(chunk, meta) {
			const c = meta && meta.decoderConfig;
			if (c && c.description && !this.avcC) { const d = c.description; this.avcC = new Uint8Array(d.buffer ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0)); }
			if (c && c.colorSpace && !this.farbe) {
				// Farbangaben des Encoders übernehmen, sonst wirken Kontrast oder Farbton falsch
				const f = c.colorSpace, w = { bt709: 1, bt470bg: 5, smpte170m: 6, 'iec61966-2-1': 13, rgb: 0 };
				this.farbe = [...u16(w[f.primaries] ?? 1), ...u16(w[f.transfer] ?? 1), ...u16(w[f.matrix] ?? 1), f.fullRange ? 128 : 0];
			}
			const a = new Uint8Array(chunk.byteLength), p = this.pos;
			chunk.copyTo(a);
			this.groessen.push(a.length); this.pos += a.length;
			if (chunk.type === 'key') this.schluessel.push(this.groessen.length);
			this.kette = this.kette.then(() => this._schreib(p, a));
		}

		async fertig() {
			await this.kette;
			const n = this.groessen.length, takt = this.fps * 1000, dauer = n * 1000, je = this.fps;
			await this._schreib(this.start + 8, new Uint8Array(u64(this.pos - this.start)));
			// je Sekunde ein Block, damit Abspieler schnell springen können
			const orte = []; let p = this.start + 16;
			for (let i = 0; i < n; i++) { if (i % je === 0) orte.push(p); p += this.groessen[i]; }
			const stsc = [[1, je]]; if (n % je) { if (n > je) stsc.push([orte.length, n % je]); else stsc[0][1] = n; }
			const { breite: b, hoehe: h } = this, zeit = [...u32(0), ...u32(0)];
			const avc1 = box('avc1', [0, 0, 0, 0, 0, 0, 0, 1], new Uint8Array(16), u16(b), u16(h), u32(4718592), u32(4718592), u32(0), u16(1), new Uint8Array(32), u16(24), [255, 255],
				box('avcC', this.avcC), box('colr', txt('nclx'), this.farbe || [0, 1, 0, 1, 0, 1, 0]));
			const stbl = box('stbl', voll('stsd', 0, u32(1), avc1), voll('stts', 0, u32(1), u32(n), u32(1000)),
				voll('stss', 0, u32(this.schluessel.length), viele(this.schluessel, u32)), voll('stsc', 0, u32(stsc.length), viele(stsc, ([a, c]) => [...u32(a), ...u32(c), ...u32(1)])),
				voll('stsz', 0, u32(0), u32(n), viele(this.groessen, u32)), voll('co64', 0, u32(orte.length), viele(orte, u64)));
			const minf = box('minf', voll('vmhd', 1, new Uint8Array(8)), box('dinf', voll('dref', 0, u32(1), voll('url ', 1))), stbl);
			const mdia = box('mdia', voll('mdhd', 0, zeit, u32(takt), u32(dauer), [0x55, 0xc4, 0, 0]), voll('hdlr', 0, u32(0), txt('vide'), new Uint8Array(12), txt('Video'), [0]), minf);
			const trak = box('trak', voll('tkhd', 3, zeit, u32(1), u32(0), u32(Math.round(dauer / takt * 1000)), new Uint8Array(16), MATRIX, u32(b * 65536), u32(h * 65536)), mdia);
			const moov = box('moov', voll('mvhd', 0, zeit, u32(1000), u32(Math.round(dauer / takt * 1000)), u32(65536), u16(256), new Uint8Array(10), MATRIX, new Uint8Array(24), u32(2)), trak);
			await this._schreib(this.pos, moov);
			return this.pos + moov.length;
		}
	}
	global.Mp4Schreiber = Mp4Schreiber;
})(window);
