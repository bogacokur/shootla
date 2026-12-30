import {oynat, sayim} from './ortak.mjs'; import {createKural, tekrarla, karma} from '../mac-kural.js'; import {createRakip, beceri} from '../mac-rakip.js';
const t0 = Date.now();
for (const sv of [.1, .3, .5, .7, .95]) { let T = 0, w = [0, 0, 0], p = 0, so = 0; const c = sayim();
  for (let i = 0; i < 150; i++) { const m = createKural({tohum: i + 1, ilk: i & 1, olay: c.olay}); c.m = m; const b = beceri(sv), a = createRakip(m, 0, b, i * 2 + 1), z = createRakip(m, 1, b, i * 2 + 2); while (m.s.faz != 'bitti' && m.s.t < 30000) { a.dusun(); z.dusun(); m.adim(); }
    T += m.s.t / 120; w[m.s.kazanan < 0 ? 2 : m.s.kazanan]++; p += m.s.o[0].puan + m.s.o[1].puan; so += m.s.son > 0; }
  const t = x => x[0] + x[1]; console.log(sv, 'sure', (T / 150).toFixed(1), 'kazanan', w, 'puan/oyuncu', (p / 300).toFixed(1), 'son atis', so, '| acik', (t(c.ai) / t(c.ad)).toFixed(2), 'savunmali', (t(c.i) / t(c.d)).toFixed(2), 'blok/sut', (t(c.b) / t(c.d)).toFixed(2), 'sut/hucum', (t(c.d) / 150 / 6).toFixed(2), 'ziplama', (t(c.z) / 150 / 6).toFixed(2), 'feyk', (t(c.f) / 150 / 6).toFixed(2)); }
console.log('ms', Date.now() - t0);
