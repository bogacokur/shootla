// node deneme/el-ayar.mjs [maç] : rakiplerin el titremesini (huy.el) orta insan modeli hedef oranda kazanacak şekilde arar. Hedefler aşağıda
import {RAKIPLER} from '../mac-rakip.js'; import {dizi, insan} from './mac-insan.mjs';
const N = +process.argv[2] || 24, H = {cirak: .8, boncuk: .74, yayli: .66, dev: .6, simsek: .53, teneke: .47, minare: .41, usta: .35}, ID = process.argv[3]?.split(',');
for (const r of RAKIPLER) { if (ID && !ID.includes(r.id)) continue; const w = el => { let t = 0; const q = {...r, huy: {...r.huy, el}}; for (const [i, kit] of ['yedi', 'kule', 'keskin', 'robo'].entries()) for (const [j, T] of [.32, .38].entries()) t += dizi(q, insan(T), kit, N, r.seviye, (i * 7 + j) * 1e5).kazan / 8; return t; };
  let a = .6, b = 3, m; for (let k = 0; k < 6; k++) { m = (a + b) / 2; w(m) < H[r.id] ? a = m : b = m; } console.log(r.id, 'el', m.toFixed(2), 'kazanma', (w(m) * 100).toFixed(0)); }
