// node deneme/ezber.mjs [maç=60] : rakibin şutu ezberlenebiliyor mu. Savunan oyuncu, rakip nişana başlayınca hep aynı süre sonra zıplar; her gecikme için şutların yüzde kaçını blokladığı
// Son sütun: her seferinde rastgele bir gecikme seçen. Hiçbir sabit gecikme öne çıkmamalı
import {createKural} from '../mac-kural.js'; import {TOPAR, gosterAdim, DAR, createRakip, beceri, RAKIPLER} from '../mac-rakip.js';
const N = +process.argv[2] || 60, D = [.2, .35, .5, .65, .8, 1, 1.2, 1.5, -1];
// Eli görünce zıplayan (son sütun 'gör'): el kalktıktan .3 sn sonra
console.log('gecikme '.padEnd(9), D.map(d => (d < 0 ? 'rast' : d.toFixed(2)).padStart(6)).join(''));
for (const r of RAKIPLER) console.log(r.id.padEnd(9), D.map(d => { let at = 0, bl = 0, sy = 0; for (let q = 0; q < N; q++) { let t0 = -1, z = 0, nb = 0; const m = createKural({tohum: q * 7919 + 11, ilk: 1, kit: ['yedi', r.kit], kalkAz: [0, r.az], cabuk: [1 + r.uzan, 0], dar: [DAR, 0], topar: [TOPAR, 1], gelis: [0, 5], olay: (ad, a, k) => { if (ad == 'kalkis' && a == 1 && m.savunmaVar()) at++; if (ad == 'blok' && k == 0) bl++; if (ad == 'sayi' && a.sahip == 1) sy++; }}), y = createRakip(m, 1, beceri(r.seviye, r.huy), q * 2 + 2);
  while (m.s.faz != 'bitti' && m.s.hucum == 1 && m.s.t < 6000) { y.dusun(); if (m.s.o[1].cek > .2) { if (!nb) { nb = 1; t0 = m.s.t; z = d < 0 ? .1 + Math.random() * 1.1 : d + (Math.random() - .5) * .06; } } else { nb = 0; } if (t0 >= 0 && m.s.t >= t0 + z * 120) { t0 = -1; m.girdi({t: m.s.t, player: 0, type: 'jump'}); } m.adim(); } } return (bl / at * 100).toFixed(0).padStart(6); }).join(''));
