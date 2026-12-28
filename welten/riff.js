/*!
 * riff.js – Lebenswelt „Korallenriff“ für das ASCII-Aquarium
 * Aufbau einer Welt und Bedeutung der Werte: siehe arten.js
 * (c) 2026 Jan Overwaul – MIT
 */
Aquarium.welt('riff', ({ zufall, hsl }) => ({
	name: 'Korallenriff', wasser: 'riff', breite: 7, huegel: 1.7, fuelle: .075, dicht: 1.3, truebe: .4,

	tiere: {
		fahnenbarsch: {
			name: 'Fahnenbarsch', dichte: 1.5, min: 6, max: 48, tempo: 56, band: [.15, .6],
			schwarm: 1, scheu: .6, neugier: .35, klein: true, beute: .65,
			bild: [">>=:'>"], farbe: ['aabbwb'],
			palette: () => { const h = Math.random() < .2 ? 305 : zufall(8, 28); return { a: hsl(h + 25, 1, .7), b: hsl(h, 1, .64), w: [255, 255, 255] }; }
		},
		schwalbe: {
			name: 'Schwalbenschwänzchen', dichte: .8, min: 4, max: 26, tempo: 48, band: [.35, .8],
			schwarm: .8, scheu: .8, neugier: .3, klein: true, beute: .35,
			bild: [">(:'>"], farbe: ['aabwb'],
			palette: () => ({ a: hsl(zufall(165, 185), .8, .58), b: hsl(zufall(160, 180), .85, .7), w: [255, 255, 255] })
		},
		clownfisch: {
			name: 'Clownfisch', dichte: .3, min: 2, max: 9, tempo: 40, band: [.7, .95], wohnt: 'anemone',
			schwarm: 0, scheu: .5, neugier: .5, klein: true,
			bild: ['  _^._  ', '>(|:|:o>', "  `~'`  "], farbe: ['  aaaa  ', 'aawaawka', '  aaaa  '],
			palette: () => { const h = zufall(16, 26); return { a: hsl(h, 1, .58), w: [255, 255, 255], k: [255, 255, 255] }; }
		},
		doktorfisch: {
			name: 'Paletten-Doktorfisch', dichte: .28, min: 1, max: 8, tempo: 44, band: [.25, .75],
			schwarm: .35, scheu: .4, neugier: .5,
			bild: ['   .-~~-. ', '>=(::~~\\o)', "   `-__-' "], farbe: ['   bbbbbb ', 'yybkkkkbwb', '   bbbbbb '],
			palette: () => ({ b: hsl(zufall(212, 222), 1, .62), k: [70, 80, 160], y: [255, 220, 60], w: [255, 255, 255] })
		},
		falterfisch: {
			name: 'Falterfisch', dichte: .17, min: 1, max: 6, tempo: 30, band: [.35, .8],
			schwarm: .3, scheu: .4, neugier: .7,
			bild: ['   _/\\__  ', '  /:::|:\\ ', '}=::::|o>-', '  \\:::|:/ ', "   `\\/''  "],
			farbe: ['   yyyyy  ', '  yyyykww ', 'yywwwwkkww', '  yyyykww ', '   yyyyy  '],
			palette: () => ({ y: hsl(zufall(46, 56), 1, .6), w: [255, 250, 225], k: [110, 95, 110] })
		},
		kaiserfisch: {
			name: 'Kaiserfisch', dichte: .08, min: 0, max: 3, tempo: 26, band: [.35, .8],
			schwarm: 0, scheu: .3, neugier: .8,
			bild: ['    _.--._  ', "  ,'=====`\\ ", '}}=======|o>', '  `.=====,/ ', "    `'--''  "],
			farbe: ['    bbbbbb  ', '  bbybybybb ', 'yyybybybykwb', '  bbybybybb ', '    bbbbbb  '],
			palette: () => ({ b: hsl(zufall(218, 232), .9, .62), y: [255, 225, 90], w: [255, 255, 255], k: [120, 170, 255] })
		},
		putzerfisch: {
			name: 'Putzerlippfisch', dichte: .1, min: 1, max: 4, tempo: 58, band: [.4, .8], pflegt: true,
			schwarm: 0, scheu: .3, neugier: 0, klein: true,
			bild: [">-==-'>"], farbe: ['bckkcwc'],
			palette: () => ({ b: [70, 150, 255], c: [130, 215, 255], k: [75, 85, 130], w: [255, 255, 255] })
		},
		seepferdchen: {
			name: 'Seepferdchen', dichte: .12, min: 1, max: 5, tempo: 9, band: [.6, .95], wohnt: 'seegras', steif: true,
			schwarm: 0, scheu: .3, neugier: .1,
			bild: ['  .^-. ', '  ( o>=', ' /:)   ', ' \\::)  ', '  ):/  ', " (_'   "],
			farbe: ['  bbbb ', '  aawaa', ' baa   ', ' baaa  ', '  aaa  ', ' aaa   '],
			palette: () => { const h = [48, 28, 330, 85][Math.floor(Math.random() * 4)]; return { a: hsl(h, .85, .66), b: hsl(h - 18, .9, .58), w: [255, 255, 255] }; }
		},
		rochen: {
			name: 'Adlerrochen', dichte: .08, min: 0, max: 2, tempo: 34, band: [.2, .7], steif: true, schlag: 2.2,
			schwarm: 0, scheu: .3, neugier: .4,
			bild: ['     /`-.       ', "    /.' .`-._   ", "~~~=<. ' . '  o)", "     `-..__..-' ", '                '],
			bild2: ['                ', '     _..--.._   ', "~~~=<. ' . '  o)", "    \\'. .,-'`   ", "     \\,-'       "],
			farbe: ['     aaaaaaaaaaa', '    awwwwwaaaaaa', 'tttaawwwwwwwaaea', '    bbbbbbbbbbbb', '    aaaaaaaaaaaa'],
			farbe2: ['                ', '     aaaaaaaa   ', 'tttaawwwwwwwaaea', '    awwwwaaaaaaa', '     aaaaaaa    '],
			palette: () => ({ a: [105, 145, 200], b: [215, 230, 240], w: [235, 245, 255], t: [130, 150, 190], e: [255, 255, 255] })
		},
		schildkroete: {
			name: 'Meeresschildkröte', dichte: .06, min: 0, max: 1, tempo: 24, band: [.2, .75], steif: true, atmet: true, schlag: 1.7,
			schwarm: 0, scheu: .15, neugier: .5,
			bild: ['     _,---._     ', "   ,'_/\\_/\\_`. _ ", ' <(_/  \\/ \\/__(o>', "    \\\\`--'\\\\`    ", '     \\\\    \\\\    '],
			bild2: ['     _,---._     ', "   ,'_/\\_/\\_`. _ ", ' <(_/  \\/ \\/__(o>', "   ,//`--'//     ", "  '/      /'     "],
			farbe: ['     ppppppp     ', '   pqqqqqqqqqp g ', ' gpqqqqqqqqqqpgwg', '   gggpppppgggg  ', '  ggggggggggggg  '],
			palette: () => ({ p: [195, 145, 80], q: [150, 165, 80], g: [120, 195, 125], w: [255, 255, 255] })
		},
		oktopus: {
			name: 'Oktopus', dichte: .08, min: 0, max: 2, tempo: 24, band: [1, 1], boden: true, tarnt: true, steif: true,
			schwarm: 0, scheu: .9, neugier: .3,
			bild: ["   .-''-.  ", '  (  o o ) ', "  `.    .' ", ' .-)()()(-.', '(_)/ )( \\_)'],
			bild2: ["   .-''-.  ", '  (  o o ) ', "  `.    .' ", ' ,-()()()-,', '/_( )/\\( )_'],
			farbe: ['   aaaaaa  ', '  aaawawaa ', '  aaaaaaaa ', ' bbbbbbbbbb', 'bbbbbbbbbbb'],
			palette: () => ({ a: [225, 120, 95], b: [195, 90, 80], w: [255, 255, 235] })
		},
		muraene: {
			name: 'Muräne', dichte: 0, min: 2, max: 2, tempo: 20, band: [1, 1], hoehle: true,
			schwarm: 0, scheu: .9, neugier: .4,
			bild: ['=~=~=~=~=~=_,--._ ', ':.:.:.:.:.:.:  o \\', "=~=~=~=~=~=-.__=='"],
			farbe: ['bbbbbbbbbbbbbbbbbb', 'ayayayayayayaaawaa', 'bbbbbbbbbbbbbbrrrb'],
			palette: () => { const h = [55, 100, 28][Math.floor(Math.random() * 3)]; return { a: hsl(h, .75, .55), b: hsl(h - 8, .7, .46), y: hsl(h + 5, .95, .75), r: [255, 150, 140], w: [255, 255, 255] }; }
		},
		einsiedler: {
			name: 'Einsiedlerkrebs', dichte: .16, min: 1, max: 6, tempo: 8, band: [1, 1], boden: true, steif: true, klein: true,
			schwarm: 0, scheu: .9, neugier: .1,
			bild: ["  ,@\\_'' ", ' (@@)_\\\\\\'], farbe: ['  ssskww ', ' sstskkkk'],
			puff: ['  ,@\\ ', ' (@@@)'], puffFarbe: ['  sss ', ' sstss'],
			palette: () => ({ s: hsl([30, 15, 280, 190][Math.floor(Math.random() * 4)], .6, .68), t: [255, 240, 215], k: [255, 110, 70], w: [255, 255, 255] })
		},
		seestern: {
			name: 'Seestern', dichte: .06, min: 1, max: 3, tempo: 4, band: [.3, 1], scheibe: true, putzt: [2.6, 1.2, 1.2],
			schwarm: 0, scheu: 0, neugier: 0,
			bild: ['    A    ', ' __/ \\__ ', "'-. * .-'", '  /.^.\\  ', " /'   '\\ "], farbe: ['    a    ', ' aaabaaa ', 'aaabbbaaa', '  aabaa  ', ' aa   aa '],
			palette: () => { const h = [12, 340, 38, 215][Math.floor(Math.random() * 4)]; return { a: hsl(h, .9, .62), b: hsl(h + 20, .95, .74) }; }
		},
		turban: {
			name: 'Turbanschnecke', dichte: .24, min: 2, max: 7, tempo: 8, band: [.15, 1], scheibe: true, klein: true, putzt: [1.7, .8, 1.4],
			schwarm: 0, scheu: .5, neugier: 0,
			bild: ["/@\\_'"], farbe: ['stskk'], puff: ['/@\\'], puffFarbe: ['sts'],
			palette: () => ({ s: hsl([150, 25, 45][Math.floor(Math.random() * 3)], .5, .66), t: [250, 235, 215], k: [170, 200, 150] })
		},
		ohrenqualle: {
			name: 'Ohrenqualle', dichte: .06, min: 1, max: 4, tempo: 9, band: [.1, .55], qualle: true,
			schwarm: 0, scheu: 0, neugier: 0, leuchtet: [255, 140, 200],
			bild: [' .-~-. ', '( 8 8 )', "'-;;;-'", '  ;;;  ', ' ; ; ; '], bild2: [' .---. ', '( 8 8 )', "'-;;;-'", ' ;;;;; ', '  ; ;  '],
			farbe: [' aaaaa ', 'abbbbba', 'aabbbaa', ' bbbbb ', ' bbbbb '],
			palette: () => ({ a: [255, 195, 225], b: [240, 135, 200] })
		},
		riffhai: {
			name: 'Riffhai', dichte: 0, min: 0, max: 1, tempo: 50, band: [.2, .7], raeuber: true,
			schwarm: 0, scheu: 0, neugier: 0,
			bild: ['            ,|           ', '\\.      __,/ |.___       ', " \\`._.-'          ``-._  ", " /,-._  ' '      |||  o`>", "//    `-..__   __..--\"'' ", '            `\\_\\         '],
			farbe: ['            kk           ', 'aa      aaaaaaaaaa       ', ' aaaaaaaaaaaaaaaaaaaaaa  ', ' aaaaabbbbbbbbbbbsssbbwaa', 'aaaaaabbbbbbbbbbbbbbbbbb ', '            aaaa         '],
			palette: () => ({ a: [150, 175, 205], b: [220, 230, 235], s: [105, 125, 155], k: [70, 80, 105], w: [255, 245, 190] })
		},
		taucher: {
			name: 'Taucher', gast: true, oft: 1.4, ab: 0, vorn: true, schlagweite: 0, schlag: 4.5, rast: 7, atem: 3.4, dichte: 0, min: 0, max: 0, tempo: 32, band: [.25, .6],
			schwarm: 0, scheu: 0, neugier: 0, glueht: 'm', strahl: [20, 4, 380, 1.4],
			bild: ['           .======.      ', '           (______) .--. ', '\\__..-=::::::::::::([o]) ', "/  `-=::::::.---.::`--'  ", '              `--\\_==    '],
			bild2: ['           .======.      ', '           (______) .--. ', ' __..-=::::::::::::([o]) ', "\\_ `-=::::::.---.::`--'  ", '              `--\\_==    '],
			farbe: ['yyyyyyyyyyyyyyyyyyyyyyyyy', 'yyyyyyyyyyyyyyyyyyyaaaaaa', 'fffaaaaaaaaaaaaaaaammmmma', 'fffaaaaaaaaaaaaaaaaaaaaaa', 'aaaaaaaaaaaaaaaaaaahhaaaa'],
			palette: () => ({ a: [120, 150, 185], y: [255, 210, 70], f: [255, 130, 70], m: [190, 245, 255], h: [240, 200, 170] })
		},
		wal: {
			name: 'Buckelwal', gast: true, ab: 105, dichte: 0, min: 0, max: 0, tempo: 34, band: [.12, .4],
			schwarm: 0, scheu: 0, neugier: 0,
			bild: [
				"                                      __..",
				"  _.                  ___....-------''    ''-------....___",
				" (  `-.       __..--''                                    ``--.._",
				"  `-.  `--''''                                                   `-.",
				"     )                        .              .                      `.",
				"  .-'  ,--..__                                           (o)   ____..-')",
				" (  ,-'       ``--..__          _,-------.       __..--------'':::::::/",
				"  `'                  ``--..__ (          `.   ,':::::::::::::::::_,-'",
				"                              ``\\           `-.`--.::::::::::_,.-'",
				"                                 `-.__         `.  ```````'''",
				"                                      ``--..__   )",
				"                                              ``'"
			],
			bildKlein: [
				"              _",
				"          _.-' `'----..__",
				" _.   _.-'               `-._",
				"( `.-'                  o    `.",
				" `. _                   __..--')",
				"( ,' `-.._    ,---.  ,-':::::,'",
				" `        `--(     `.`-..--''",
				"              `-._   )",
				"                  `-'"
			],
			farbe: 'a', palette: () => ({ a: [120, 160, 215] })
		}
	},

	pflanzen: {
		anemone:  { name: 'Anemone', haeufig: .17, koralle: true, hoehe: [.12, .18], triebe: [1, 1], abstand: 1, art: 'anemone', wind: 1, glut: .5, varianten: [[[170, 90, 140], [255, 170, 215]], [[120, 130, 70], [215, 245, 140]], [[110, 85, 170], [195, 170, 255]]] },
		geweih:   { name: 'Geweihkoralle', haeufig: .18, koralle: true, deckung: true, hoehe: [.2, .38], triebe: [1, 1], abstand: 1, art: 'geweih', wind: 0, glut: .5, varianten: [[[185, 110, 70], [255, 205, 140]], [[80, 105, 200], [165, 205, 255]], [[190, 80, 130], [255, 175, 205]]] },
		faecher:  { name: 'Fächerkoralle', haeufig: .15, koralle: true, deckung: true, hoehe: [.22, .38], triebe: [1, 1], abstand: 1, art: 'faecher', wind: .35, varianten: [[[150, 45, 110], [240, 95, 165]], [[190, 70, 40], [255, 150, 70]], [[120, 70, 180], [195, 135, 255]]] },
		hirn:     { name: 'Hirnkoralle', haeufig: .15, koralle: true, hoehe: [.12, .2], triebe: [1, 1], abstand: 1, art: 'hirn', wind: 0, glut: .35, varianten: [[[95, 130, 75], [185, 215, 110]], [[165, 105, 85], [240, 185, 140]], [[70, 135, 130], [140, 230, 205]]] },
		tisch:    { name: 'Tischkoralle', haeufig: .1, koralle: true, deckung: true, hoehe: [.18, .32], triebe: [1, 1], abstand: 1, art: 'tisch', wind: 0, varianten: [[[130, 100, 80], [225, 185, 120]], [[95, 100, 150], [170, 180, 245]]] },
		roehre:   { name: 'Röhrenschwamm', haeufig: .1, koralle: true, hoehe: [.2, .36], triebe: [1, 1], abstand: 1, art: 'roehre', wind: 0, varianten: [[[165, 120, 40], [255, 215, 85]], [[115, 75, 160], [200, 145, 245]]] },
		seegras:  { name: 'Seegras', haeufig: .15, hoehe: [.18, .36], triebe: [4, 6], abstand: 1.6, art: 'band', wind: 1.3, farben: [[55, 150, 95], [150, 220, 110]] }
	},

	deko: {
		hoehle: {
			hoehle: true,
			bild: ['      _.--..__     ', '   .-\'  .    .`-.  ', '  /  .  ____  .  \\ ', " /    .'    `.  . \\", '(  . (        )   :', '(____(        )____)'],
			farbe: [150, 135, 150]
		},
		riffstein: { bild: ['      __.._       ', "   _.'  . `-._    ", " ,'  . o    . `.  ", '(  .    .  o    ) ', " `-..__________,' "], farbe: [155, 130, 135] },
		muschel: {
			bild: ['  _.-._ _.-._  ', ' /~^~^~V~^~^~\\ ', "(`-|_|_|_|_|-')", " `-._|_|_|_.-' "],
			farbzeilen: ['  mmmmm mmmmm  ', ' mnmnmnmnmnmnm ', 'sssssssssssssss', ' sssssssssssss '],
			palette: { m: [80, 200, 230], n: [175, 110, 245], s: [225, 210, 185] }
		},
		amphore: { bild: ['   _==_  ', ' (.)  (.)', "  /::  \\ ", ' ( ::   )', '  \\::  / ', '   `--\'  '], farbe: [215, 140, 95] }
	},

	/* Szenen der Vorführung, siehe vorfuehrung.js */
	szenen: [
		{
			name: 'Riff', dauer: 19, blende: 5, ein: { stunde: 34.5, stroemung: .8, blasen: .6, lampeFarbe: '#ffe8d0', lampeX: .62, lampeBreite: .8 },
			ereignisse: [[4, a => a.gast('wal')], [9, a => a.fuettern(a.W * .5, a.oben, 9)]],
			lang: {
				dauer: 140, blende: 35, ereignisse: [[14, a => a.gast('wal')], [45, a => a.fuettern(a.W * .5, a.oben, 9)], [70, a => a.fuettern(a.W * .7, a.oben, 8)],
					[90, a => a.einwerfen('muenze', a.W * .35)], [112, a => a.fuettern(a.W * .3, a.oben, 9)]]
			}
		},
		{
			name: 'Riff am Abend', dauer: 11, blende: 5, ein: { stunde: 42.9, stroemung: .8, lampeFarbe: '#ff9a50', lampeHell: 1.2, lampeX: .74, lampeBreite: .7, raeuber: true },
			lang: { dauer: 90, blende: 35, ereignisse: [[15, a => a.gast('taucher')], [55, a => a.fuettern(a.W * .65, a.oben, 9)]] }
		},
		{
			name: 'Riff bei Nacht', dauer: 13, blende: 5, ein: { stunde: 47, stroemung: .3, blasen: .3, lampeFarbe: '#6a6cff', lampeHell: .4, lampeX: .5, lampeBreite: 1, leuchten: .8, raeuber: true },
			lang: { dauer: 110, blende: 35, ereignisse: [[50, a => a.gast('wal')]] }
		}
	]
}));
