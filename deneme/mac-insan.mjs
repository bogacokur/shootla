// İnsan modeline göre rakipler: node mac-insan.mjs [maç=60] [tepki sn listesi=.30,.36,.42,.48] [kit=yedi] ['{"yayli":.1}' denenecek seviyeler]
// İnsan: orta nişan, sabit tepki (görme + dokunma), az feyk. Çıktı: kazanma yüzdesi, iki yanın blok oranı ve isabeti
import {createKural} from '../mac-kural.js'; import {TOPAR, gosterAdim, DAR, createRakip, beceri, RAKIPLER} from '../mac-rakip.js';
export const insan = (tepki, nisan = .45, feyk = .15) => ({...beceri(nisan), tepki, oynama: .035, atla: .9, tahmin: .1, feyk, kor: true});
export function dizi(r, b, kit, N, seviye = r.seviye, t0 = 0, az = r.az) {
  const c = {w: 0, at: [0, 0], blok: [0, 0], say: [0, 0], sure: 0};
  let g = .4, sv = 0; for (let q = 0; q < N; q++) { let m = null, y = null; m = createKural({tohum: t0 + q * 7919 + 11, ilk: q & 1, kit: [kit, r.kit], kalkAz: [0, az], cabuk: [process.env.ESKI ? 0 : 1 + r.uzan, 0], dar: [DAR, 0], topar: [TOPAR, 1], gelis: [0, 5], olay: (ad, a, k) => { if (!m) return; if (ad == 'kalkis') c.at[a]++; if (ad == 'blok') { c.blok[k]++; if (!k && sv) { sv = 0; g = y.beceri.goster = gosterAdim(g, true); } } if (ad == 'at' && a.sahip && m.savunmaVar()) sv = 1; if ((ad == 'sayi' || ad == 'kacti') && a.sahip && sv) { sv = 0; g = y.beceri.goster = gosterAdim(g, false); } if (ad == 'sayi') c.say[a.sahip]++; }}); const x = createRakip(m, 0, b, q * 2 + 1); y = createRakip(m, 1, beceri(seviye, r.huy), q * 2 + 2); y.beceri.goster = g;
    while (m.s.faz != 'bitti') { x.dusun(); y.dusun(); m.adim(); } c.w += m.s.kazanan == 0 ? 1 : m.s.kazanan < 0 ? .5 : 0; c.sure += m.s.t / 120; }
  return {kazan: c.w / N, blokBen: c.blok[0] / c.at[1], blokO: c.blok[1] / c.at[0], isBen: c.say[0] / c.at[0], isO: c.say[1] / c.at[1], sure: c.sure / N, goster: g};
}
if (process.argv[1]?.endsWith('mac-insan.mjs')) {
  const N = +process.argv[2] || 60, T = (process.argv[3] || '.30,.36,.42,.48').split(',').map(Number), kit = process.argv[4] || 'yedi', S = JSON.parse(process.argv[5] || '{}'), y = x => (x * 100).toFixed(0).padStart(3);
  for (const r of RAKIPLER) console.log(r.id.padEnd(8), T.map(t => { const c = dizi(r, insan(t), kit, N, S[r.id] ?? r.seviye); return `${t}: kazanma ${y(c.kazan)}% blok ben ${y(c.blokBen)} o ${y(c.blokO)} isabet ${y(c.isBen)}/${y(c.isO)}`; }).join(' | '));
}
