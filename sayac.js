/* Kimliksiz günlük sayaç (uygulama/OLCUM-ONERI.md, B seçeneği). Yalnız uygulamada (YEREL) ve ayar.json'da sayac adresi varken çalışır; yoksa hiçbir şey yazmaz, yollamaz, düğmesi görünmez.
   Deneme sürümünün olcum.js'iyle ilgisi yoktur.

   GİDEN: {surum, gunler: [{kurulum, gun, mac, teklif, izlenen}]}    kurulum günü, o günden beri kaçıncı gün (ilk gün 0), o gün biten maç, çıkan ve sonuna kadar izlenen +10 sn teklifi
     Başka hiçbir alan yoktur: kimlik, dil, cihaz, saat yok. Kurulum günü bilinmiyorsa (sayaçtan önce oynanmış kayıt) gun -1, kurulum yerine oynanan gün gider; geri dönüş hesabına girmez.
   NE ZAMAN: günde en çok bir istek, ana sayfa sakinken. Yalnız BİTMİŞ ve en az bir maçı olan günler; en çok son 5'i, 14 günden eski olmayanlar.
   NEREDE HAYIR: Google'ın onay aracı (UMP) bu açılışta "onay gerekmez" (NOT_REQUIRED) demedikçe hiçbir şey gitmez. Onay bölgesinde (REQUIRED, OBTAINED) sayılmış günler de silinir.
     Yollamadan hemen önce bölge yeniden sorulur: uygulama günlerce arkada kalıp başka ülkede açılabilir. Cevap yoksa gitmez, 10 dakika sonra yeniden sorulur.

   BİR GÜN ASLA İKİ KEZ SAYILMAZ, bunun bedeli bazen hiç sayılmamasıdır:
     1. Gün önce "gönderildi" diye işaretlenir, işaret kalıcı depoya iner (kalici), SONRA yollanır. Arada kapanırsa ya da cevap gelmezse yeniden yollanmaz: istek varmış olabilir.
        Yalnız iki halde geri alınır: istek hiç çıkmadıysa, ya da sunucu açıkça "yazmadım" dediyse (503). O zaman da ertesi gün denenir.
     2. İşaretli gün, saat geri alınsa da bir daha sayılmaz ve yollanmaz.
     3. Yedekten dönen kayıt (silip kurma, yeni telefon) eski olabilir: bekleyen günler atılır, dönülen gün ve öncesi kapanır; kurulum günü korunur. Bunu IZ anlar: yedeğe girmeyen, bu telefonun son yazdığı kaydın özeti.
   KAPATMA yedeğe girmeyen KAPALI anahtarında da durur: iki yerden biri kapalı diyorsa kapalıdır, dönen eski kayıt sayacı açamaz.
   Kalan açık: telefon bütünüyle (iPhone'dan iPhone'a) kopyalanır ve ikisi de açılırsa bekleyen gün iki kez gidebilir; kimliksiz ayırt edilemez.

     sayacKur({sakin(), bolge(), bolgeSor()})  mac()  teklif()  tamam()  dilYenile()      hepsini reklam.js çağırır */
import {YEREL} from './kopru.js';
import {YAYIN} from './yayin.js';
import {kaydet, kalici} from './sekme.js';
import {ozet} from './depo.js';
import {t} from './dil.js';

/* ---------- kararlar: saf ---------- */
export const SAKLA = 5, YAS = 14, UST = 100;
const DEPO = 'sonsaniye-sayac', IZ = 'shootla-sayac', KAPALI = 'shootla-sayac-kapali', iki = n => String(n).padStart(2, '0'), gunMu = g => typeof g == 'string' && /^\d{4}-\d\d-\d\d$/.test(g) && !isNaN(Date.parse(g)), n0 = v => Number.isFinite(+v) && +v > 0 ? Math.min(UST, Math.floor(+v)) : 0;
export const gunu = (d = new Date()) => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
/** b gününden a gününe kaç gün var */
export const fark = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
const once = (g, n) => new Date(Date.parse(g) - n * 864e5).toISOString().slice(0, 10);
/** kur: kurulum günü ('' bilinmiyor), gon: bir daha sayılmayacak günler, istek: son isteğin günü, gun: {gün: [maç, teklif, izlenen]} */
export function topla(v) {
  if (!v || typeof v != 'object') v = {}; const gun = {};
  for (const g of Object.keys(v.gun && typeof v.gun == 'object' ? v.gun : {}).filter(gunMu).sort().slice(-YAS - 2)) { const x = v.gun[g]; if (Array.isArray(x)) { const c = n0(x[1]); gun[g] = [n0(x[0]), c, Math.min(c, n0(x[2]))]; } }
  return {v: 1, kur: gunMu(v.kur) ? v.kur : '', gon: Array.isArray(v.gon) ? v.gon.filter(gunMu).slice(-60) : [], istek: gunMu(v.istek) ? v.istek : '', gun, kapali: v.kapali === true};
}
/** Bitmiş günler: bugün ve (saat oynatıldıysa) gelecek girmez */
const biten = (d, bugun) => Object.keys(d.gun).filter(g => g < bugun).sort();
export const secim = (d, bugun) => biten(d, bugun).filter(g => d.gun[g][0] && fark(bugun, g) <= YAS && !d.gon.includes(g)).slice(-SAKLA);
/** Günde bir istek. Batıya uçan ya da saati bir gün geri alan beklesin; çok ileri bir tarih ise bozuk saatten kalmadır */
export const istekOlur = (d, bugun) => !d.istek || d.istek < bugun || fark(d.istek, bugun) > 1;
export const govde = (d, L, surum) => ({surum, gunler: L.map(g => { const n = d.kur ? fark(g, d.kur) : -1, [mac, teklif, izlenen] = d.gun[g]; return {kurulum: n < 0 ? g : d.kur, gun: Math.max(-1, n), mac, teklif, izlenen}; })});

/* ---------- durum ---------- */
let d = null, I = null, tekGun = '', yolda = false, bekle = 0, sakin = 0, dugme = null;
const oku = k => { try { return localStorage.getItem(k); } catch { return null; } }, json = m => { try { return JSON.parse(m); } catch { return null; } };
function yaz() { const m = JSON.stringify(d); if (!kaydet(DEPO, m)) return false; try { localStorage.setItem(IZ, ozet(m)); } catch {} return true; }
const kapaliYaz = () => { try { d.kapali ? localStorage.setItem(KAPALI, '1') : localStorage.removeItem(KAPALI); } catch {} };
function ac() {
  const ham = oku(DEPO), v = json(ham), iz = oku(IZ), b = gunu(), var_ = v?.v === 1; d = topla(var_ ? v : null);
  if (!var_ && !(json(oku('sonsaniye-ilerleme'))?.oyun > 0 || json(oku('sonsaniye-reklam'))?.mac > 0)) d.kur = b;      // hiç oynanmamış kayıt: kurulum bugün. Oynanmışsa kurulum günü bilinmez
  if (var_ ? iz !== ozet(ham) : iz) { d.gun = {}; d.gon = [...d.gon, ...Array.from({length: YAS + 1}, (_, i) => once(b, YAS - i))].slice(-60); }      // yedekten dönmüş
  if (oku(KAPALI)) d.kapali = true; if (d.kapali) { d.gun = {}; kapaliYaz(); } yaz();
}
const onayli = () => ['REQUIRED', 'OBTAINED'].includes(I.bolge());
function say(i, g = gunu()) { if (!d || d.kapali || onayli() || d.gon.includes(g)) return ''; const x = d.gun[g] ||= [0, 0, 0]; if (x[i] < (i == 2 ? x[1] : UST)) x[i]++; yaz(); return g; }
export const mac = () => { say(0); };
export const teklif = () => { tekGun = say(1); };
/** Gece yarısını geçen teklif, çıktığı güne yazılır */
export const tamam = () => { if (tekGun && d.gun[tekGun]) say(2, tekGun); tekGun = ''; };

/* ---------- gönderme ---------- */
const uygun = () => !d.kapali && !document.hidden && navigator.onLine !== false && I.bolge() == 'NOT_REQUIRED' && I.sakin();
async function yolla() {
  const hazir = () => { const b = gunu(); return istekOlur(d, b) && secim(d, b).length; }; if (yolda || Date.now() < bekle || !hazir()) return; yolda = true;
  const an = Date.now(), yer = await I.bolgeSor().catch(() => ''); if (yer != 'NOT_REQUIRED') bekle = Date.now() + 6e5; if (yer != 'NOT_REQUIRED' || !uygun() || !hazir()) { yolda = false; return; }
  const b = gunu(), L = secim(d, b), m = JSON.stringify(govde(d, L, YAYIN.surum)), al = biten(d, b).map(g => [g, d.gun[g]]), istek = d.istek;
  const geri = () => { for (const [g, x] of al) { d.gon = d.gon.filter(y => y != g); if (!d.kapali && !onayli()) d.gun[g] = x; } yaz(); };
  try {
    for (const [g] of al) { delete d.gun[g]; d.gon.push(g); } d.istek = b;
    const indi = yaz() && await kalici(); if (!indi || !uygun() || Math.abs(Date.now() - an) > 6e4) { d.istek = istek; geri(); if (!indi) bekle = Date.now() + 6e5; return; }      // hiçbir şey çıkmadı
    const k = new AbortController(), z = setTimeout(() => k.abort(), 5000);
    // text/plain: tarayıcı önden ayrı bir izin isteği (preflight) yollamasın. accept-language: tarayıcı telefonun dilini kendiliğinden eklemesin
    try { const c = await fetch(YAYIN.sayac, {method: 'POST', body: m, headers: {'content-type': 'text/plain', 'accept-language': 'en'}, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'error', signal: k.signal}); if (c.status == 503) geri(); } catch {} finally { clearTimeout(z); }
  } finally { yolda = false; }
}
function bak() {
  if (dugme.hidden != onayli()) dugme.hidden = onayli(); if (onayli() && Object.keys(d.gun).length) { d.gun = {}; yaz(); }
  sakin = uygun() ? sakin + 1 : 0; if (sakin >= 2) { sakin = 0; yolla(); }
}

export function dilYenile() { if (!dugme) return; dugme.textContent = t(d.kapali ? 'ayar.sayacKapali' : 'ayar.sayacAcik'); dugme.setAttribute('aria-pressed', !d.kapali); }
export function sayacKur(iste) {
  if (!YEREL || !/^https:\/\/\S+$/.test(YAYIN.sayac || '')) return; I = iste; ac();
  dugme = document.createElement('button'); dugme.id = 'ayarSayac'; dugme.className = 'ikinci'; dilYenile(); document.getElementById('ayarNasil').parentElement.before(dugme);
  dugme.addEventListener('click', () => { dugme.blur(); d.kapali = !d.kapali; if (d.kapali) d.gun = {}; kapaliYaz(); yaz(); dilYenile(); });
  setInterval(bak, 2000);
}
/** Denemeler için */
export const durum = () => d;
