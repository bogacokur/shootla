// node deneme/mantik.mjs : tarih mantığının saf sınaması (tarayıcısız). TZ=America/New_York ile de çalıştır
import {HAFTALAR, ESYA, TUR, DONUS_ARA, odul, gunNo, bosDurum, temizle, hazirMi, gor, al, gorunum} from '../gunluk.js';
let kotu = 0; const T = (ad, ok, ek = '') => { if (!ok) kotu++; console.log(ok ? 'tamam' : 'HATA ', ad, ek); };
const an = (y, a, g, s = 12, d = 0) => new Date(y, a - 1, g, s, d).getTime(), G0 = (k, s = 12) => an(2027, 1, 1 + k, s);
const oyna = (gunler, s = bosDurum()) => { const l = []; for (const g of gunler) { s = gor(s, G0(g)); const r = al(s, G0(g)); if (r) s = r.s; l.push(r?.sira ?? null); } return {s, l}; };
// tablo
T('dort hafta, yedi gun', HAFTALAR.length == 4 && HAFTALAR.every(h => h.length == 7) && TUR == 28);
T('yildiz haftadan haftaya buyur, elmas yalniz 7. gun ve 10', [0, 1, 3, 4].every(g => HAFTALAR.every((h, i) => !i || h[g].at(-1).n > HAFTALAR[i - 1][g].at(-1).n)) && HAFTALAR.every(h => h.every((g, i) => g.filter(p => p.tur == 'elmas').reduce((t, p) => t + p.n, 0) == (i == 6 ? 10 : 0))));
T('butun esyalar tabloda ve bir kez', (() => { const l = HAFTALAR.flat(2).filter(p => p.tur == 'esya').map(p => p.id); return l.every(i => ESYA[i]) && new Set(l).size == l.length && l.length == Object.keys(ESYA).length; })());
T('28. gun ozel forma', odul(27)[0].id == 'renk.safak');
// gün değişimi, gece yarısı, yaz saati
{ let r = al(bosDurum(), an(2027, 3, 5, 23, 59)); T('ilk gun hemen', r.sira === 0); T('ayni gun ikinci yok', al(r.s, an(2027, 3, 5, 23, 59) + 30e3) === null); const r2 = al(r.s, an(2027, 3, 6, 0, 0)); T('gece yarisi yeni odul', r2?.sira === 1); T('gece yarisindan sonra ayni gun yok', al(r2.s, an(2027, 3, 6, 23, 59)) === null); }
{ let s = bosDurum(), n = 0, g0 = null, ok = true; for (let i = 0; i < 800; i++) { const t = new Date(2027, 0, 1 + i, 0, 30).getTime(), g = gunNo(t); if (g0 !== null && g != g0 + 1) ok = false; g0 = g; const r = al(s, t); if (r) { s = r.s; n++; } if (al(s, new Date(2027, 0, 1 + i, 23, 30).getTime())) ok = false; } T('800 gun, yaz saati dahil, gunde tam bir odul', ok && n == 800, process.env.TZ || ''); }
// kaçırılan günler
{ const {l, s} = oyna([0, 1, 2, 9, 10, 60]); T('gun kacirmak sirayi bozmaz', JSON.stringify(l) == '[0,1,2,3,4,5]', l); T('kart alinan haftayi gosterir', (() => { const v = gorunum(s, gunNo(G0(60))); return !v.hazir && v.bugun == 5 && v.gunler.filter(x => x.alindi).length == 6; })()); }
// 28 gün dönüşü
{ const {s, l} = oyna(Array.from({length: 57}, (_, i) => i)); T('57 gunde uc tur basi', l.every((x, i) => x === i) && s.n == 57); T('dort hafta farkli', new Set([0, 7, 14, 21].map(b => JSON.stringify([0, 1, 2, 3, 4, 5, 6].map(i => odul(b + i))))).size == 4); T('29. gun basa doner', JSON.stringify(odul(28)) == JSON.stringify(odul(0))); T('defter sinirli', s.alinan.length <= 60);
  const v = gorunum(oyna([0, 1, 2, 3, 4, 5, 6]).s, gunNo(G0(6))); T('7. gun alininca hafta tikli kalir', v.gunler.every(x => x.alindi) && v.hafta == 0 && v.gunler[6].bugun); T('ertesi gun yeni hafta', gorunum(oyna([0, 1, 2, 3, 4, 5, 6]).s, gunNo(G0(7))).hafta == 1); }
// zaten sahip olunan
{ const p = odul(6, id => id == 'kuyruk.gokkusagi'); T('sahip olunan esya yildiz olur, elmas ayri kalir', p.length == 2 && p[0].tur == 'yildiz' && p[0].n == ESYA['kuyruk.gokkusagi'].yerine && p[1].tur == 'elmas' && p[1].n == 10, JSON.stringify(p)); T('taninmayan esya yildiz olur', odul(2, () => false, () => false)[0].tur == 'yildiz'); }
// saat oyunları
{ let {s, l} = oyna([0, 1, 0, 1, 0, 1]); T('ileri geri: ayni gun iki kez odemez', JSON.stringify(l) == '[0,1,null,null,null,null]', l); T('sonra gercek yeni gun acik', oyna([2], s).l[0] === 2); }
{ const {l} = oyna([400, 0, 1, 2, 3]); T('yil ileri saat duzelince ertesi gun acik', JSON.stringify(l) == '[0,null,1,2,3]', l); }
{ const {l} = oyna([400, 0, 400, 0, 400, 0]); T('uzak ileri geri kazandirmaz', l.filter(x => x !== null).length == 1, l); }
{ const {l} = oyna([5, 4, 5, 6]); T('batiya ucus (bir gun geri)', JSON.stringify(l) == '[0,null,null,1]', l); }
{ const {l} = oyna([...Array.from({length: 30}, (_, i) => i), ...Array.from({length: 30}, (_, i) => i)]); const son = l.slice(30); let bos = 0, en = 0; for (const x of son) { bos = x === null ? bos + 1 : 0; en = Math.max(en, bos); } T('30 gun ileri sarip donen en cok 2 gun bekler', en <= 2, 'en uzun bekleme ' + en); }
{ let en = 0, cift = 0; for (let k = 0; k < 3000; k++) { let s = bosDurum(), g = 0, bekle = new Set(), once = null; for (let i = 0; i < 40; i++) { g += [1, 1, 1, 0, -1, -3, 5, 40, -40][Math.random() * 9 | 0]; s = gor(s, G0(g)); const r = al(s, G0(g)); if (r?.sira != null) { if (g === once) cift++; once = g; s = r.s; bekle.clear(); } else { if (r) s = r.s; if (g !== once) bekle.add(g); en = Math.max(en, bekle.size); } } } T('3000 rastgele saat: art arda ayni gun odeme yok', cift == 0); T('3000 rastgele saat: en cok 2 farkli gun beklenir', en <= 2, en); }
// dönüş hediyesi
{ let {s} = oyna([0]); T('6 gun ara hediye yok', !gor(s, G0(6)).donusVar); const d = gor(s, G0(DONUS_ARA)); T('7 gun ara tek hediye', d.donusVar); const r = al(d, G0(7)); T('hediye odulle birlikte bir kez', r.donus && r.sira === 1 && al(r.s, G0(7)) === null && !gor(r.s, G0(8)).donusVar); T('almadan cikinca hediye bekler', gor(d, G0(9)).donusVar); T('ilk kez gelen hediye almaz', !gor(bosDurum(), G0(0)).donusVar); let q = al(d, G0(7)).s; q = gor(gor(q, G0(0)), G0(7)); T('ileri geri ile ayni gun hediye yinelenmez', !q.donusVar); }
// bozuk kayıt
T('bozuk kayitlar', [null, 5, 'x', [], {n: -3}, {n: 'a', son: {}, alinan: 'x', engel: [null, 1.5], gordu: 'NaN'}, {n: 1e99, gordu: 1e300}, {n: 4, son: null, alinan: [3, 3, 'q']}, {v: 9, n: 2}].every(v => { const s = temizle(JSON.parse(JSON.stringify(v))); return s.n >= 0 && typeof hazirMi(s, 20000) == 'boolean' && al(s, G0(3)) !== undefined && gorunum(s, 20000).gunler.length == 7; }));
console.log(kotu ? kotu + ' HATA' : 'hepsi tamam'); process.exit(kotu ? 1 : 0);
