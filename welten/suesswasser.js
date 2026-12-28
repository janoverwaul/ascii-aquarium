/*!
 * suesswasser.js – Lebenswelt „Süßwasser“ für das ASCII-Aquarium
 * Aufbau einer Welt und Bedeutung der Werte: siehe arten.js
 * (c) 2026 Jan Overwaul – MIT
 */
Aquarium.welt('suesswasser', ({ zufall, hsl }) => ({
	name: 'Süßwasser', wasser: 'klar',

	tiere: {
		neon: {
			name: 'Neonsalmler', dichte: 1.7, min: 6, max: 64, tempo: 62, band: [.22, .72],
			schwarm: 1, scheu: .7, neugier: .35, klein: true, beute: .72,
			bild: [">=='>"], farbe: ['rrcwc'],
			palette: () => ({ r: [255, 70, 80], c: [70, 225, 255], w: [255, 255, 255] })
		},
		guppy: {
			name: 'Guppy', dichte: .55, min: 2, max: 24, tempo: 46, band: [.08, .5],
			schwarm: .4, scheu: .4, neugier: .8, klein: true, beute: .28,
			bild: ["}}=('>"], farbe: ['aabbwb'],
			palette: () => { const h = zufall(0, 360); return { a: hsl(h, .95, .64), b: hsl(h + 50, .7, .74), w: [255, 255, 255] }; }
		},
		goldfisch: {
			name: 'Goldfisch', dichte: .2, min: 1, max: 8, tempo: 36, band: [.3, .8],
			schwarm: .25, scheu: .25, neugier: .9,
			bild: ['   _/|_  ', '}}<(((.o>', "   `\\'   "],
			farbe: ['   aaaa  ', 'aabbbbbwb', '   aaa   '],
			palette: () => { const h = zufall(12, 42); return { a: hsl(h, 1, .58), b: hsl(h + 8, 1, .66), w: [255, 250, 235] }; }
		},
		skalar: {
			name: 'Skalar', dichte: .14, min: 1, max: 6, tempo: 26, band: [.25, .65],
			schwarm: .3, scheu: .45, neugier: .5,
			bild: ['  //|   ', ' //||_  ', '>=|:|(o>', ' \\\\||~  ', '  \\\\|   '],
			farbe: ['  gsg   ', ' gsgsg  ', 'ggsgsgwg', ' gsgsg  ', '  gsg   '],
			palette: () => ({ g: hsl(zufall(42, 60), .75, .74), s: [120, 125, 165], w: [255, 90, 70] })
		},
		kampffisch: {
			name: 'Kampffisch', dichte: 0, min: 1, max: 1, tempo: 30, band: [.2, .55],
			schwarm: 0, scheu: .1, neugier: .6, revier: true,
			bild: [' ,;;%%.   ', '{{{%%((.o>', " `;;%%'   "],
			farbe: [' aaabba   ', 'aaabbcccwc', ' aaabba   '],
			palette: () => { const h = [350, 285, 215][Math.floor(Math.random() * 3)]; return { a: hsl(h, .95, .62), b: hsl(h + 25, .9, .68), c: hsl(h - 15, .7, .56), w: [255, 255, 255] }; }
		},
		kugelfisch: {
			name: 'Kugelfisch', dichte: .07, min: 1, max: 3, tempo: 22, band: [.35, .85],
			schwarm: 0, scheu: .6, neugier: 1,
			bild: ['  .--.  ', '-=(:: o)', "  '--'  "],
			farbe: ['  bbbb  ', 'aabbbbwb', '  llll  '],
			puff: ["  ,'^\"^'.  ", '  < : : >  ', '-=< :: O >', "  < : : >  ", "  '.,v,.'  "],
			puffFarbe: ['  bbbbbbb  ', '  b b b b  ', 'aab bb w b', '  l l l l  ', '  lllllll  '],
			palette: () => ({ a: [215, 170, 70], b: [240, 205, 95], l: [250, 240, 205], w: [255, 255, 255] })
		},
		wels: {
			name: 'Panzerwels', dichte: .16, min: 1, max: 6, tempo: 30, band: [1, 1], boden: true,
			schwarm: .3, scheu: .3, neugier: .3,
			bild: ['   _/|__  ', '>={:::_.o~'], farbe: ['   aaaaa  ', 'aabbbbbbwl'],
			palette: () => ({ a: [190, 140, 100], b: [215, 170, 125], w: [255, 255, 255], l: [235, 205, 170] })
		},
		garnele: {
			name: 'Garnele', dichte: .28, min: 2, max: 14, tempo: 15, band: [1, 1], boden: true,
			schwarm: 0, scheu: .8, neugier: .1, klein: true,
			bild: ["_,((('-"], farbe: ['aabcbwl'],
			palette: () => { const h = Math.random() < .7 ? zufall(-5, 18) : 205; return { a: hsl(h, .9, .6), b: hsl(h, .95, .64), c: [255, 240, 235], w: [255, 255, 255], l: hsl(h, .6, .75) }; }
		},
		qualle: {
			name: 'Qualle', dichte: .08, min: 1, max: 4, tempo: 9, band: [.15, .7], qualle: true,
			schwarm: 0, scheu: 0, neugier: 0, leuchtet: [150, 110, 255],
			bild: [' .-"-. ', '(_:_:_)', ' )(() )', ' ( )(( ', '  ) (  '],
			bild2: [' .---. ', '(_:_:_)', ' ( )(( ', ' )(() )', '  ( )  '],
			farbe: [' aaaaa ', 'abababa', ' bbbbbb', ' bbbbb ', '  bbb  '],
			palette: () => ({ a: [205, 170, 255], b: [150, 125, 245] })
		},
		antennenwels: {
			name: 'Antennenwels', dichte: .06, min: 1, max: 2, tempo: 58, band: [.2, .9], scheibe: true, huscht: true, putzt: [4.6, 1.8, 5],
			schwarm: 0, scheu: .8, neugier: 0,
			// Bauchansicht: er klebt mit dem Saugmaul an der Scheibe
			bild: ["  \\ | | /  ", "   \\.-./   ", "~~(  O  )~~", "  /`---'\\  ", " /|:::::|\\ ", "/_|:::::|_\\", "   \\:::/   ", "    |:|    ", "   /_|_\\   "],
			bild2: ["  \\ | | /  ", "   \\.-./   ", "~~(  o  )~~", "  /`---'\\  ", " /|:::::|\\ ", "/_|:::::|_\\", "   \\:::/   ", "    |:|    ", "   /_|_\\   "],
			bildAb: ["   \\~|~/   ", "    |:|    ", "   /:::\\   ", "\\~|:::::|~/", " \\|:::::|/ ", "  \\.---./  ", "~~(  O  )~~", "   /'-'\\   ", "  / | | \\  "],
			farbe: ["  a a a a  ", "   aaaaa   ", "aab  m  baa", "  bbbbbbb  ", " ffcccccff ", "fffcccccfff", "   bcccb   ", "    bcb    ", "   fffff   "],
			farbeAb: ["   fffff   ", "    bcb    ", "   bcccb   ", "fffcccccfff", " ffcccccff ", "  bbbbbbb  ", "aab  m  baa", "   aaaaa   ", "  a a a a  "],
			palette: () => ({ a: [215, 165, 110], b: [185, 135, 90], c: [235, 205, 160], f: [150, 105, 75], m: [255, 150, 140] })
		},
		schnecke: {
			name: 'Große Schnecke', dichte: .09, min: 1, max: 3, tempo: 7, band: [.3, 1], scheibe: true, putzt: [3.4, 1.3, 1.4],
			schwarm: 0, scheu: .5, neugier: 0,
			bild: ["  .--.  ''", " / _  \\//", "( (@)  )o)", "_`-..-'__/"],
			farbe: ['  ssss  kk', ' s t  skk ', 's ttt  skk', 'kssssskkkk'],
			puff: ["  .--.  ", " / _  \\ ", "( (@)  )", " `-..-' "], puffFarbe: ['  ssss  ', ' s t  s ', 's ttt  s', ' ssssss '],
			palette: () => { const h = zufall(15, 45); return { s: hsl(h, .8, .6), t: hsl(h - 10, .9, .72), k: [225, 200, 165] }; }
		},
		schneckchen: {
			name: 'Kleine Schnecke', dichte: .28, min: 2, max: 7, tempo: 9, band: [.15, 1], scheibe: true, klein: true, putzt: [1.6, .7, 1],
			schwarm: 0, scheu: .5, neugier: 0,
			bild: ["_@_'"], farbe: ['kskk'], puff: ['(@)'], puffFarbe: ['sss'],
			palette: () => ({ s: hsl([20, 45, 340, 200][Math.floor(Math.random() * 4)], .75, .66), k: [225, 205, 170] })
		},
		barsch: {
			name: 'Raubbarsch', dichte: 0, min: 0, max: 1, tempo: 44, band: [.25, .75],
			schwarm: 0, scheu: 0, neugier: 0, raeuber: true,
			bild: ['     _/\\/\\/|__   ', '\\\\ ,/ | | | : \\_ ', ' >=:: | | | : O >', "// `\\_|_|_|_:__='", '      \\/  \\/     '],
			farbe: ['     aaaaaaaaa   ', 'aa bb s s s b bb ', ' aabb s s s b w b', 'aa bbbsbsbsbbbbbr', '      aa  aa     '],
			palette: () => ({ a: [235, 110, 70], b: [150, 190, 120], s: [60, 95, 75], w: [255, 230, 90], r: [235, 110, 90] })
		}
	},

	pflanzen: {
		vallisnerie: { name: 'Vallisnerie', haeufig: .28, deckung: true, hoehe: [.45, .85], triebe: [3, 5], abstand: 1.5, art: 'band', farben: [[70, 205, 95], [120, 235, 110]], wind: 1.2 },
		haarnixe:    { name: 'Haarnixe', haeufig: .17, deckung: true, hoehe: [.3, .6], triebe: [1, 2], abstand: 5, art: 'feder', farben: [[60, 190, 120], [130, 240, 150]], wind: .8 },
		ludwigie:    { name: 'Rote Ludwigie', haeufig: .17, hoehe: [.2, .42], triebe: [2, 3], abstand: 3, art: 'blatt', farben: [[215, 75, 85], [255, 140, 110]], wind: .6 },
		anubias:     { name: 'Anubias', haeufig: .16, hoehe: [.08, .14], triebe: [1, 1], abstand: 1, art: 'busch', farben: [[45, 150, 80], [95, 200, 105]], wind: .25 },
		gras:        { name: 'Nadelsimse', haeufig: .22, hoehe: [.03, .07], triebe: [6, 9], abstand: 1, art: 'gras', farben: [[95, 200, 85], [165, 235, 110]], wind: .5 }
	},

	deko: {
		kiesel: { bild: ['  ___  ', ' /  .\\ ', '(_____)'], farbe: [135, 140, 155] },
		fels: { bild: ['     ____    ', '   _/ .  \\_  ', '  /  :   . \\ ', ' / .    :   \\', '(____________)'], farbe: [120, 125, 145] },
		bogen: { bild: ['   _.-----._   ', ' /` _.---._ `\\ ', '| :/       \\: |', '| :|       |. |', '|__|       |__|'], farbe: [175, 145, 115] },
		krug: { bild: ['   _==_ ', ' .(    )', '(  ::  )', ' `.__.` '], farbe: [205, 120, 80] }
	},

	/* Szenen der Vorführung, siehe vorfuehrung.js */
	szenen: [
		{ name: 'Morgen', dauer: 10, blende: 6, ein: { stunde: 8.6, lampeHell: .5, lampeX: .22 }, lang: { dauer: 75, blende: 28 } },
		{
			name: 'Mittag', dauer: 12, blende: 5, ein: { stunde: 12.5, lampeHell: .9, lampeX: .34 },
			ereignisse: [[1, a => a.einsetzen('guppy', a.W * .45)], [4, a => a.fuettern(a.W * .6, a.oben, 9)], [6, a => a.fuettern(a.W * .4, a.oben, 9)]],
			lang: {
				dauer: 110, blende: 22, ereignisse: [[12, a => a.einsetzen('guppy', a.W * .45)], [25, a => a.fuettern(a.W * .6, a.oben, 9)], [27, a => a.fuettern(a.W * .55, a.oben, 6)],
					[50, a => a.fuettern(a.W * .35, a.oben, 9)], [62, a => a.einsetzen('goldfisch', a.W * .7)], [74, a => a.fuettern(a.W * .7, a.oben, 8)], [94, a => a.fuettern(a.W * .4, a.oben, 9)]]
			}
		},
		{
			name: 'Schwarzwasser', dauer: 12, blende: 5, ein: { wasser: 'schwarzwasser', stunde: 14, lampeX: .36, lampeHell: 1.2, lampeBreite: .7, truebung: .55, raeuber: true },
			lang: { dauer: 95, blende: 30, ereignisse: [[34, a => a.fuettern(a.W * .4, a.oben, 9)], [55, a => a.einwerfen('flasche', a.W * .7)], [80, a => a.fuettern(a.W * .3, a.oben, 8)]] }
		},
		{
			name: 'Pflege', dauer: 27, blende: 4, ein: { modus: 'pflege', lebenstempo: 2.5, algen: 8, stunde: 15, lampeX: .5, lampeHell: 1.2, lampeBreite: .9 },
			ereignisse: [[17, a => a.setOptionen({ algen: 0, lebenstempo: 1 })]], wischen: [17.5, 26],
			lang: { dauer: 135, blende: 22, ein: k => ({ lebenstempo: 1.4, algen: Math.min(8, 2.6 / k) }), ereignisse: [[99, a => a.setOptionen({ algen: 0, lebenstempo: 1 })]], wischen: [101, 130] }
		},
		{ name: 'Grüner Monitor', dauer: 10, blende: 4, ein: { wasser: 'monitor', stunde: 16, leuchten: .7, lampeX: .66 }, lang: { dauer: 60, blende: 18, ereignisse: [[20, a => a.fuettern(a.W * .5, a.oben, 9)], [42, a => a.fuettern(a.W * .7, a.oben, 8)]] } },
		{ name: 'Nacht', dauer: 12, blende: 5, ein: { stunde: 22.6, lampeFarbe: '#7a86ff', lampeHell: .55, lampeX: .5, lampeBreite: .9, stroemung: .3, blasen: .3, leuchten: .75 }, lang: { dauer: 85, blende: 35 } }
	]
}));
