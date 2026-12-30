// Çift dengesi: CIFT tablosunu hesaplar. node mac-denge.mjs [maç/seviye] [adım] [dino,zuzu: yalnız bunların çiftleri]
import {createKural, KIT} from '../mac-kural.js'; import {createRakip, beceri} from '../mac-rakip.js';
const N = +process.argv[2] || 60, A = +process.argv[3] || 5, SV = [.35, .6, .85], ids = Object.keys(KIT), SEC = process.argv[4]?.split(','), C = {}; let ek = 7e5, en = 0, sinirda = [];
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { if (SEC && !SEC.includes(ids[i]) && !SEC.includes(ids[j])) continue; const ad = ids[i] + '-' + ids[j]; let d = 0, W = 0;
  for (let a = 0; a < A; a++) { let w = 0; const cift = {[ad]: d}; for (const sv of SV) for (let q = 0; q < N; q++) { const m = createKural({tohum: ++ek, ilk: q & 1, kit: [ids[i], ids[j]], cift}), b = beceri(sv), x = createRakip(m, 0, b, ek * 2), y = createRakip(m, 1, b, ek * 2 + 1); while (m.s.faz != 'bitti') { x.dusun(); y.dusun(); m.adim(); } w += m.s.kazanan == 0 ? 1 : m.s.kazanan < 0 ? .5 : 0; } W = w / N / 3; if (a < A - 1) d = Math.max(-.22, Math.min(.22, d + (W - .5) * .4 / (1 + a * .45))); }
  C[ad] = +d.toFixed(3); en = Math.max(en, Math.abs(d)); if (Math.abs(d) > .2) sinirda.push(ad + ' ' + W.toFixed(2)); }
console.log('{' + Object.entries(C).map(([k, v]) => `'${k}': ${v}`).join(', ') + '}'); console.log('en büyük düzeltme', en, 'sınırda', sinirda);
