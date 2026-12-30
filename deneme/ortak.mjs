import {createKural, KIT, TIK, KURAL} from '../mac-kural.js';
import {createRakip, beceri} from '../mac-rakip.js';
export function oynat({tohum, kit = ['yedi', 'yedi'], ilk = 0, b0, b1, ek = {}, sar}) {
  const m = createKural({tohum, kit, ilk, ...ek}); const st = {sutlar: [[0, 0], [0, 0]], blok: 0, at: 0}; 
  let r0 = createRakip(m, 0, b0, tohum * 2 + 1), r1 = createRakip(m, 1, b1, tohum * 2 + 2); if (sar) [r0, r1] = sar(m, r0, r1);
  while (m.s.faz != 'bitti' && m.s.t < 30000) { r0.dusun(); r1.dusun(); m.adim(); } return m;
}
/** savunmalı turlardaki isabet, blok ve zıplama sayımı */
export function sayim() { const c = {d: [0, 0], i: [0, 0], b: [0, 0], z: [0, 0], ad: [0, 0], ai: [0, 0], f: [0, 0], m: null};
  c.olay = (ad, a, b) => { const sav = c.m?.savunmaVar(); if (ad == 'kalkis') (sav ? c.d : c.ad)[a]++; if (ad == 'sayi') (sav ? c.i : c.ai)[a.sahip]++; if (ad == 'blok') c.b[b]++; if (ad == 'zipla' && sav) c.z[a]++; if (ad == 'feyk') c.f[a]++; }; return c; }
