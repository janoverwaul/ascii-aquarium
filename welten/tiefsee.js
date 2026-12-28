/*!
 * tiefsee.js – Lebenswelt „Tiefsee“ für das ASCII-Aquarium
 * Aufbau einer Welt und Bedeutung der Werte: siehe arten.js
 * (c) 2026 Jan Overwaul – MIT
 */
Aquarium.welt('tiefsee', ({ zufall, hsl }) => ({
	name: 'Tiefsee', wasser: 'tiefsee', breite: 8, huegel: 1.5, fuelle: .07, dicht: 1.1, dekodicht: 1.7, truebe: .6, sonne: .1, oberflaeche: false, schnee: 1,

	tiere: {
		laternenfisch: {
			name: 'Laternenfisch', dichte: 1.4, min: 6, max: 44, tempo: 50, band: [.12, .65],
			schwarm: 1, scheu: .6, neugier: .3, klein: true, beute: .65, glueht: 'g',
			bild: ['>=:.:o>'], farbe: ['bbgbgwb'],
			palette: () => ({ b: hsl(zufall(205, 225), .45, .62), g: [110, 220, 255], w: [255, 255, 255] })
		},
		beilfisch: {
			name: 'Silberbeilfisch', dichte: .5, min: 3, max: 16, tempo: 34, band: [.25, .7],
			schwarm: .7, scheu: .8, neugier: .3, klein: true, beute: .35, glueht: 'g',
			bild: ['  _/\\ ', '>=|:O)', '  `\\/ '], farbe: ['  sss ', 'sssgws', '  ggg '],
			palette: () => ({ s: [175, 195, 215], g: [120, 170, 255], w: [255, 255, 255] })
		},
		angler: {
			name: 'Anglerfisch', dichte: .1, min: 1, max: 3, tempo: 15, band: [.35, .85],
			schwarm: 0, scheu: .15, neugier: .2, steif: true, lockt: true, glueht: 'l', laterne: [15, 2, 150, [130, 255, 215]],
			bild: ['          _,--.  ', "     __.-'_   \\  ", "\\\\ ,'  .   `. (@)", ' >=(  .  (O) _\\  ', "// `.   ,VvVvV'  ", '     `-.^A^A^_)  ', "        `'''     "],
			farbe: ['          ccccc  ', '     aaaaaaaaac  ', 'aaaaaaaaaaaaaalll', ' aaaaaaaaeeeeaa  ', 'aaaaaaaaatttttt  ', '     aaatttttaa  ', '        aaaa     '],
			palette: () => { const h = zufall(-10, 25); return { a: hsl(h, .32, .55), c: hsl(h, .3, .66), t: [255, 250, 230], e: [255, 240, 190], l: [150, 255, 220] }; }
		},
		kronenqualle: {
			name: 'Kronenqualle', dichte: .16, min: 1, max: 6, tempo: 9, band: [.08, .7], qualle: true,
			schwarm: 0, scheu: 0, neugier: 0, leuchtet: [80, 150, 255], glueht: 'g',
			bild: ['  .-~-.  ', ' /:(@):\\ ', '(_,-_-,_)', ' ) ( ) ( ', '( ) ( ) )'], bild2: ['  .---.  ', ' /:(@):\\ ', '(_,-_-,_)', ' ( ) ( ) ', ' ) ( ) ( '],
			farbe: ['  aaaaa  ', ' aagggaa ', 'ggggggggg', 'bbbbbbbbb', 'bbbbbbbbb'],
			palette: () => ({ a: [255, 95, 110], b: [225, 90, 150], g: [120, 190, 255] })
		},
		kammqualle: {
			name: 'Rippenqualle', dichte: .16, min: 1, max: 6, tempo: 9, band: [.1, .75], qualle: true,
			schwarm: 0, scheu: 0, neugier: 0, leuchtet: [110, 255, 190], glueht: 's', schillert: 's',
			bild: ['  .-.  ', ' /:|:\\ ', '(:|:|:)', ' \\:|:/ ', "  `-'  "], bild2: ['  ,-.  ', ' (|:|) ', '(:|:|:)', ' (|:|) ', "  `-'  "],
			farbe: ['  aaa  ', ' asssa ', 'asssssa', ' asssa ', '  aaa  '],
			palette: () => ({ a: [185, 225, 240], s: [120, 255, 200] })
		},
		staatsqualle: {
			name: 'Staatsqualle', dichte: .05, min: 0, max: 2, tempo: 12, band: [.15, .6], wellig: 4,
			schwarm: 0, scheu: .1, neugier: 0, glueht: 'gs', schillert: 's', leuchtet: [120, 130, 255],
			bild: ['.~:~.~:~.~:~.~:~.~:~@Oo'], farbe: ['ssssssssssssssssssssggg'],
			palette: () => ({ s: [140, 160, 255], g: [200, 225, 255] })
		},
		dumbo: {
			name: 'Dumbo-Oktopus', dichte: .07, min: 1, max: 2, tempo: 14, band: [.45, .9], steif: true, schlag: 2.4,
			schwarm: 0, scheu: .3, neugier: .9,
			bild: [' _ .---. _ ', "( `     ' )", " `( o o )' ", '  /)/|\\(\\  ', "   ' ' '   "], bild2: ['   .---.   ', " .'     '. ", '(_( o o )_)', '  /)/|\\(\\  ', "  ' ' ' '  "],
			farbe: ['aaaaaaaaaaa', 'aaaaaaaaaaa', 'aaaawawaaaa', 'bbbbbbbbbbb', 'bbbbbbbbbbb'],
			palette: () => { const h = [18, 340, 45][Math.floor(Math.random() * 3)]; return { a: hsl(h, .85, .72), b: hsl(h - 10, .7, .6), w: [255, 255, 255] }; }
		},
		pelikanaal: {
			name: 'Pelikanaal', dichte: .06, min: 0, max: 2, tempo: 22, band: [.4, .8], wellig: 2,
			schwarm: 0, scheu: .9, neugier: .4, glueht: 'g',
			bild: ['            _.--._', "~~~~----====' o  >", '            `-.__/'], farbe: ['            aaaaaa', 'ggbbbbbbaaaaaawaaa', '            aaaaaa'],
			puff: ['            _.--._', "~~~~----====' o  /", '           (    ( ', '            \\    \\', "             `-..'"], puffFarbe: ['            aaaaaa', 'ggbbbbbbaaaaaawaaa', '           aaaaaa ', '            aaaaaa', '             aaaaa'],
			palette: () => ({ a: [150, 140, 190], b: [110, 105, 160], g: [255, 120, 160], w: [255, 255, 255] })
		},
		riesenkrabbe: {
			name: 'Riesenkrabbe', dichte: .07, min: 0, max: 2, tempo: 11, band: [1, 1], boden: true, steif: true, schlag: 3,
			schwarm: 0, scheu: .3, neugier: .1,
			bild: [' _/\\   _.--._   /\\_ ', '/   \\_( o  o )_/   \\', "  _/\\/`-.__.-'\\/\\_  ", ' /  /  /    \\  \\  \\ '], bild2: [' _/\\   _.--._   /\\_ ', '/   \\_( o  o )_/   \\', "  _/\\/`-.__.-'\\/\\_  ", '/  /  /      \\  \\  \\'],
			farbe: [' bbb   aaaaaa   bbb ', 'bbbbbbaawaawaabbbbbb', '  bbbbaaaaaaaabbbb  ', 'bbbbbbbbbbbbbbbbbbbb'],
			palette: () => ({ a: [255, 130, 80], b: [225, 110, 80], w: [255, 255, 255] })
		},
		seegurke: {
			name: 'Seeschweinchen', dichte: .16, min: 1, max: 5, tempo: 6, band: [1, 1], boden: true, steif: true,
			schwarm: 0, scheu: .1, neugier: 0,
			bild: [' ,^^^^^^. ', '(:o::o::)<', " '' '' '' "], farbe: [' aaaaaaaa ', 'aabaabaaab', ' bbbbbbbb '],
			palette: () => ({ a: [255, 175, 190], b: [235, 130, 155] })
		},
		assel: {
			name: 'Riesenassel', dichte: .14, min: 1, max: 4, tempo: 9, band: [1, 1], boden: true, steif: true, klein: true,
			schwarm: 0, scheu: .9, neugier: .1,
			bild: [' .-=-=-. ', '<(|||||o>'], farbe: [' aaaaaaa ', 'bababaawb'], puff: ['  .--. ', ' (@@@@)'], puffFarbe: ['  aaaa ', ' abbbba'],
			palette: () => ({ a: [200, 190, 215], b: [160, 145, 185], w: [255, 255, 255] })
		},
		dreibein: {
			name: 'Dreibeinfisch', dichte: .07, min: 1, max: 2, tempo: 8, band: [1, 1], boden: true, steif: true,
			schwarm: 0, scheu: .4, neugier: .2,
			bild: ['  _..--._   ', '>==:::::(o> ', '   /     \\  ', '  /       \\ '], farbe: ['  aaaaaaa   ', 'aaabbbbbawa ', '   cccccccc ', '  ccccccccc '],
			palette: () => ({ a: [190, 205, 190], b: [150, 170, 160], c: [215, 225, 235], w: [255, 255, 255] })
		},
		seeaal: {
			name: 'Meeraal', dichte: 0, min: 1, max: 1, tempo: 20, band: [1, 1], hoehle: true,
			schwarm: 0, scheu: .8, neugier: .4,
			bild: ['-=-=-=-=-=_.--._', '            o  >', "-=-=-=-=-=`-==='"], farbe: ['aaaaaaaaaaaaaaaa', '            w  a', 'bbbbbbbbbbbbbbbb'],
			palette: () => ({ a: [165, 185, 200], b: [215, 225, 225], w: [255, 255, 160] })
		},
		schlangenstern: {
			name: 'Schlangenstern', dichte: .06, min: 1, max: 2, tempo: 26, band: [.3, 1], scheibe: true, huscht: true, putzt: [2.6, 1.2, 1.6],
			schwarm: 0, scheu: .3, neugier: 0,
			bild: ['~.       .~', "  `\\.^./'  ", '~~--(*)--~~', "  ./'v`\\.  ", "~'       `~"], farbe: ['aaaaaaaaaaa', 'aaaaaaaaaaa', 'aaaabbbaaaa', 'aaaaaaaaaaa', 'aaaaaaaaaaa'],
			palette: () => { const h = [20, 300, 190][Math.floor(Math.random() * 3)]; return { a: hsl(h, .6, .62), b: hsl(h + 25, .85, .75) }; }
		},
		napfschnecke: {
			name: 'Napfschnecke', dichte: .2, min: 2, max: 6, tempo: 7, band: [.15, 1], scheibe: true, klein: true, putzt: [1.7, .8, 1.4],
			schwarm: 0, scheu: .5, neugier: 0,
			bild: ["/^\\_'"], farbe: ['stskk'], puff: ['/^\\'], puffFarbe: ['sts'],
			palette: () => ({ s: [190, 205, 225], t: [255, 245, 220], k: [170, 180, 200] })
		},
		viperfisch: {
			name: 'Viperfisch', dichte: 0, min: 0, max: 1, tempo: 44, band: [.2, .75], raeuber: true, glueht: 'g',
			schwarm: 0, scheu: 0, neugier: 0,
			bild: ['        __..---.__    ', "\\\\  _.-' . . . .  O`. ", ' >=(: : : : : :  ,VV/ ', '//  `-._ . . . . `AA\\ ', "        ``--..__..--' "],
			farbe: ['        aaaaaaaaaa    ', 'aaaaaaaaagggggggaaeaaa', ' aaabbbbbbbbbbbbaattta', 'aaaaaaaaagggggggaattta', '        aaaaaaaaaaaaaa'],
			palette: () => ({ a: [110, 150, 175], b: [75, 105, 135], g: [255, 90, 110], t: [255, 255, 240], e: [255, 235, 120] })
		},
		pottwal: {
			name: 'Pottwal', gast: true, oft: 1, ab: 110, dichte: 0, min: 0, max: 0, tempo: 32, band: [.1, .4],
			schwarm: 0, scheu: 0, neugier: 0,
			bild: [
				"                                        ___....-------------....____",
				"  _                        __...--''''''                            ``-.",
				" ( `-.            __..--'''                                             \\",
				"  `-. `-..___.--''      .                                                |",
				"    )                                             (o)                    |",
				"  .-' ,-.._                                      ____________________.__/",
				" (_,-'     ``--..__         ___                 (__:_:_:_:_:_:_:_:_:_/",
				"                   ``--..__(   `-.         __..--'",
				"                           `\\     `.__..--'",
				"                             `-.__)"
			],
			bildKlein: [
				"             ___..------..__",
				" _.     _.-''               `.",
				"( `.-.-'                 o    |",
				" `. _              _________.-'",
				"( ,' `-.._   ,--. (_:_:_:_:/",
				" `        `-(    `.`-..-'",
				"             `-.__)"
			],
			farbe: 'a', palette: () => ({ a: [130, 160, 205] })
		},
		riesenkalmar: {
			name: 'Riesenkalmar', gast: true, oft: 1, ab: 80, schlagweite: 1.1, dichte: 0, min: 0, max: 0, tempo: 38, band: [.2, .6],
			schwarm: 0, scheu: 0, neugier: 0,
			bild: [
				"~~~~~~~~~~--..____                       ___",
				"  ~~~~--..__   ___`--..___..----------'''   \\\\_",
				" ~~~~~~~~~~~`--'     (O)  :  .  :  .  :  .     `>",
				"  ~~~~--''   `--..__.---'`--..__________     /-'",
				"~~~~~~~~~--''''                          `--'"
			],
			farbe: 'a', palette: () => ({ a: [255, 120, 105] })
		},
		tauchboot: {
			name: 'Tauchboot', gast: true, oft: 1.4, ab: 0, vorn: true, schlagweite: 0, schlag: 14, dichte: 0, min: 0, max: 0, tempo: 42, band: [.35, .6],
			schwarm: 0, scheu: 0, neugier: 0, glueht: 'wl', atem: .5, strahl: [26, 4, 620, 2.4],
			bild: ['           _|_              ', "        .-'___`-.           ", "   __.-'  (___)  `--.._     ", '==/  _   .---. .---.   `.   ', '=(  (_)  | o | | o |    )=O ', "==\\      `---' `---'   ,'   ", "   `--..____________..-'    ", '     [=====]  [=====]       '],
			bild2: ['           _|_              ', "        .-'___`-.           ", "   __.-'  (___)  `--.._     ", '  /  _   .---. .---.   `.   ', '=(  (_)  | o | | o |    )=O ', "  \\      `---' `---'   ,'   ", "   `--..____________..-'    ", '     [=====]  [=====]       '],
			farbe: ['           ggg              ', '        aaaaaaaaa           ', '   aaaaaaawwwaaaaaaaaaa     ', 'ggaaaaaaaaaaaaaaaaaaaaaaa   ', 'gaaaaaaaaawwwaaawwwaaaaaall ', 'ggaaaaaaaaaaaaaaaaaaaaaaa   ', '   aaaaaaaaaaaaaaaaaaaaa    ', '     ggggggg  ggggggg       '],
			palette: () => ({ a: [255, 205, 70], g: [165, 175, 185], w: [255, 240, 180], l: [235, 250, 255] })
		}
	},

	pflanzen: {
		roehrenwurm: { name: 'Röhrenwürmer', haeufig: .28, koralle: true, deckung: true, hoehe: [.16, .34], triebe: [1, 1], abstand: 1, art: 'wuermer', wind: .5, glut: .25, farben: [[185, 190, 185], [255, 70, 75]] },
		glasschwamm: { name: 'Glasschwamm', haeufig: .18, koralle: true, hoehe: [.14, .28], triebe: [1, 1], abstand: 1, art: 'roehre', wind: 0, glut: .5, varianten: [[[90, 150, 175], [170, 240, 255]], [[130, 110, 175], [215, 190, 255]]] },
		seefeder:    { name: 'Seefeder', haeufig: .2, koralle: true, hoehe: [.18, .36], triebe: [1, 2], abstand: 6, art: 'feder', wind: .7, glut: 1, varianten: [[[170, 80, 60], [255, 165, 95]], [[70, 90, 190], [130, 175, 255]]] },
		kaltkoralle: { name: 'Kaltwasserkoralle', haeufig: .2, koralle: true, deckung: true, hoehe: [.16, .3], triebe: [1, 1], abstand: 1, art: 'geweih', wind: 0, glut: .2, varianten: [[[170, 150, 140], [255, 240, 225]], [[190, 95, 60], [255, 165, 110]]] },
		tiefanemone: { name: 'Tiefseeanemone', haeufig: .14, koralle: true, hoehe: [.1, .15], triebe: [1, 1], abstand: 1, art: 'anemone', wind: 1, glut: .5, varianten: [[[130, 55, 70], [255, 130, 130]], [[70, 110, 120], [140, 245, 230]]] }
	},

	deko: {
		raucher: { rauch: true, bild: ['   _()_   ', '   )::(   ', '  (.::.)  ', '  /:. :\\  ', ' (: .:: ) ', ' /.:  .:\\ ', '(_:_._:__)'], eigen: .2, farbe: [185, 145, 130] },
		walknochen: { bild: ['  _.--.--.--.--._     ', ' / / / / / / / / `.__ ', '| | | | | | | | (o  `)', " \\ \\ \\ \\ \\ \\ \\ \\ `VVV'"], eigen: .2, farbe: [225, 225, 210] },
		raucher2: { rauch: true, bild: ['   ()   ', '  )::(  ', ' (.: :) ', ' /: .:\\ ', '(_:__._)'], eigen: .2, farbe: [170, 140, 150] },
		truhe: { bild: ['  .-----.  ', ' /___o___\\ ', ' |  [_]  | ', ' |_______| '], farbzeilen: ['  hhhhhhh  ', ' hhhhghhhh ', ' hhhggghhh ', ' hhhhhhhhh '], palette: { h: [190, 130, 80], g: [255, 220, 100], s: [190, 130, 80] }, eigen: .25 },
		anker: { bild: ['   (_)   ', '  --+--  ', '    |    ', '\\   |   /', " `-.|.-' "], eigen: .2, farbe: [180, 160, 150] }
	},

	// steht einmal im Becken; voll = ab dieser Zeile undurchsichtig, loch = Öffnung [Spalte ab Mitte, Zeilen über Grund]
	wahrzeichen: {
		name: 'Schiffswrack', ab: 100, voll: 4, loch: [0, 3], hoehle: true, eigen: .28, farbe: [215, 150, 115],
		bild: [
			"               |\\                      |                       ",
			"               | \\         _____       |                       ",
			"            |  |  \\       |_o__|       |  ____                 ",
			"            |__|___\\______|    |____ __|_|o_o_|__          /|  ",
			"\\`---.______________________________' `_______________.---'/   ",
			" \\   o    o    o     .   __..-.._   .    o    o    o   . /    ",
			"  \\ .     .         /  .'        `.   \\        .        /     ",
			"   \\   .      . /\\ /  (            )   \\_   .     .   ./      ",
			"    \\_    .    /  V    \\          / .    `.      .   _/       ",
			"      `-.__.--'    `----`-.____.-'---------`-.____.-'         "
		],
		bildKlein: [
			"          |\\        |      ",
			"          | \\   __  |      ",
			"  ________|__\\_|_o|_|____  ",
			"\\`__________________ ____/ ",
			" \\  o  o  _.---._  o  o /  ",
			"  \\ .   .'       `. .  /   ",
			"   `-.__(_________)__.'    "
		]
	},

	/* Szenen der Vorführung, siehe vorfuehrung.js */
	szenen: [
		{
			name: 'Tiefsee', dauer: 17, blende: 5, ein: { stunde: 48.5, lampe: true, lampeFarbe: '#9ab8ff', lampeHell: .55, lampeX: .32, lampeBreite: .7, stroemung: .3, blasen: .2, leuchten: .8 },
			ereignisse: [[4, a => a.fuettern(a.W * .4, a.oben, 9)], [12, a => a.gast('tauchboot', 1)]],
			lang: { dauer: 120, blende: 30, ereignisse: [[20, a => a.gast('pottwal')], [55, a => a.fuettern(a.W * .4, a.oben, 9)], [90, a => a.fuettern(a.W * .7, a.oben, 9)]] }
		},
		{
			name: 'Am Wrack', dauer: 15, blende: 4, ein: { stunde: 50, lampe: false, lampeX: .5, stroemung: .3, blasen: .2, leuchten: .8 },
			lang: { dauer: 120, blende: 25, ereignisse: [[14, a => a.gast('tauchboot')], [95, a => a.fuettern(a.W * .5, a.oben, 9)]] }
		},
		{
			name: 'Leuchten im Dunkeln', dauer: 12, blende: 4, ein: { stunde: 52, lampe: false, lampeX: .5, stroemung: .2, blasen: .1, leuchten: 1, raeuber: true },
			lang: { dauer: 100, blende: 25, ereignisse: [[25, a => a.gast('riesenkalmar')]] }
		}
	]
}));
