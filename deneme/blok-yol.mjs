// node deneme/blok-yol.mjs [maç] [kit] : rakibi bloklamanın kolay bir yolu var mı. Her satır bir oynayış, her sütun bir rakip: bloklanan şut yüzdesi / rakibin elinin göründüğü süre (sn, oyuncuya uyar)
import {createKural} from '../mac-kural.js'; import {TOPAR, gosterAdim, DAR, createRakip, macBecerisi, RAKIPLER} from '../mac-rakip.js';
const N = +process.argv[2] || 30, kit = process.argv[3] || 'yedi', T = 120;
const YOL = {
  'hiç zıplamaz': () => false,
  'durmadan basar': (s, d) => s.t % 24 == 0,
  'top gelince zıplar': (s, d) => s.elde && d.elde == 1,
  'top gelince .3 sn': (s, d) => d.elde == 36,
  'nişanda .15 sn': (s, d) => d.cek == 18,
  'nişanda .3 sn': (s, d) => d.cek == 36,
  'nişanda .4 sn': (s, d) => d.cek == 48,
  'nişanda .5 sn': (s, d) => d.cek == 60,
  'el kalkınca .4 sn': (s, d) => d.kalk == 48,
  'el kalkınca .15 sn': (s, d) => d.kalk == 18,
  'el kalkınca .25 sn': (s, d) => d.kalk == 30,
};
for (const [ara, ad2] of [[1.7, 'olağan'], [3, 'uzakta']]) for (const ad in YOL) console.log((ad2 + ' ' + ad).padEnd(28), RAKIPLER.map(r => { let at = 0, bl = 0, g = .4, sv = 0; for (let q = 0; q < N; q++) { let m = null, y = null; m = createKural({tohum: q * 7919 + 11, ilk: 1, kit: [kit, r.kit], kalkAz: [0, r.az], cabuk: [1 + r.uzan, 0], dar: [+(process.env.DAR ?? DAR), 0], topar: [TOPAR, 1], gelis: [0, 5], olay: (o, a, k) => { if (o == 'kalkis' && a == 1 && m?.savunmaVar()) at++; if (o == 'blok' && k == 0) bl++; if (!y) return; if (o == 'blok' && !k && sv) { sv = 0; g = y.beceri.goster = gosterAdim(g, true); } if (o == 'at' && a.sahip && m.savunmaVar()) sv = 1; if ((o == 'sayi' || o == 'kacti') && a.sahip && sv) { sv = 0; g = y.beceri.goster = gosterAdim(g, false); } }}); y = createRakip(m, 1, macBecerisi(r, 0, false), q * 2 + 2); y.beceri.goster = g; const d = {elde: 0, cek: 0, kalk: 0}; let s = m.s;
  while (s.faz != 'bitti' && s.hucum == 1 && s.t < 6000) { if (s.t % 40 == 0) m.girdi({t: s.t, player: 0, type: 'move', x: ara}); y.dusun(); const p = s.o[1]; d.elde = s.elde && m.savunmaVar() ? d.elde + 1 : 0; d.cek = p.cek > .2 ? d.cek + 1 : 0; d.kalk = p.kalkis || d.kalk && d.kalk < 60 ? d.kalk + 1 : 0; if (!s.o[0].hal && YOL[ad](s, d)) m.girdi({t: s.t, player: 0, type: 'jump'}); m.adim(); } } return (bl / at * 100).toFixed(0).padStart(4) + '/' + g.toFixed(2).slice(1); }).join(''));
