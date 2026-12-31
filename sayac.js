/* Kimliksiz günlük sayaç (uygulama/OLCUM-ONERI.md, B seçeneği). Yalnız uygulamada (YEREL) ve ayar.json'da sayac adresi varken çalışır; yoksa hiçbir şey yazmaz, yollamaz, sormaz, düğmesi görünmez.
   Deneme sürümünün olcum.js'iyle ilgisi yoktur.

   ÖNCE İZİN: oyuncu "Evet" diyene kadar hiçbir maç sayılmaz, kurulum günü yazılmaz, istek çıkmaz. Soru bir kez, küçük bir panelde gelir:
     yalnız onay gerekmeyen bölgede (NOT_REQUIRED), en az SOR_MAC maç bitince, ana sayfa sakinken; izin sorularıyla (UMP, izleme izni), günlük ödülle ve öteki panellerle üst üste gelmez.
     Hayır: bir daha sorulmaz. Cevapsız kapatılırsa da sorulmaz: bütün ömründe SOR_KEZ kez, yani bir kez sorulur (sayı, panel açılırken yazılır).
     Paneldeki Gizlilik bağlantısı sayfayı telefonun tarayıcısında açar, cevap sayılmaz; adresi boşsa görünmez.
     Ayarlar'daki düğme her zaman iki yöne de çalışır; oradan açmak da izindir.

   GİDEN: {surum, gunler: [{kurulum, gun, mac, teklif, izlenen}]}    kurulum günü (oyuncunun ilk evet dediği gün), o günden beri kaçıncı gün (ilk gün 0), o gün biten maç, çıkan ve sonuna kadar izlenen +10 sn teklifi
     Başka hiçbir alan yoktur: kimlik, dil, cihaz, saat yok. Kurulum günü bilinmiyorsa (saat geri alınmış, kayıt bozulmuş) gun -1, kurulum yerine oynanan gün gider; geri dönüş hesabına girmez.
   NE ZAMAN: günde en çok bir istek, ana sayfa sakinken. Yalnız BİTMİŞ ve en az bir maçı olan günler; en çok son 5'i, 14 günden eski olmayanlar.
   NEREDE HAYIR: Google'ın onay aracı (UMP) bu açılışta "onay gerekmez" (NOT_REQUIRED) demedikçe hiçbir şey gitmez. Onay bölgesinde (REQUIRED, OBTAINED) sayılmış günler de silinir.
     Yollamadan hemen önce bölge yeniden sorulur: uygulama günlerce arkada kalıp başka ülkede açılabilir. Cevap yoksa gitmez, 10 dakika sonra yeniden sorulur.

   BİR GÜN ASLA İKİ KEZ SAYILMAZ, bunun bedeli bazen hiç sayılmamasıdır:
     1. Gün önce "gönderildi" diye işaretlenir, işaret kalıcı depoya iner (kalici), SONRA yollanır. Arada kapanırsa ya da cevap gelmezse yeniden yollanmaz: istek varmış olabilir.
        Yalnız iki halde geri alınır: istek hiç çıkmadıysa, ya da sunucu açıkça "yazmadım" dediyse (503). O zaman da ertesi gün denenir.
     2. İşaretli gün, saat geri alınsa da bir daha sayılmaz ve yollanmaz.
     3. Yedekten dönen kayıt (silip kurma, yeni telefon) eski olabilir: bekleyen günler atılır, dönülen gün ve öncesi kapanır; kurulum günü korunur. Bunu IZ anlar: yedeğe girmeyen, bu telefonun son yazdığı kaydın özeti.
   HAYIR yedeğe girmeyen KAPALI anahtarında da durur: iki yerden biri hayır diyorsa kapalıdır, dönen eski kayıt sayacı açamaz. Kaç kez sorulduğu da öyle (SORU): büyük olan geçerlidir.
   Kalan açık: telefon bütünüyle (iPhone'dan iPhone'a) kopyalanır ve ikisi de açılırsa bekleyen gün iki kez gidebilir; kimliksiz ayırt edilemez.

     sayacKur({sakin(), bolge(), bolgeSor(), mac(): biten maç, baskaSoru(): başka izin sorusu sırada ya da yeni soruldu})  soruAcik()  mac()  teklif()  tamam()  dilYenile()      hepsini reklam.js çağırır */
import {YEREL} from './kopru.js';
import {YAYIN} from './yayin.js';
import {kaydet, kalici} from './sekme.js';
import {ozet} from './depo.js';
import {t} from './dil.js';
import {adresMi} from './baglanti.js';

/* ---------- kararlar: saf ---------- */
export const SAKLA = 5, YAS = 14, UST = 100, SOR_MAC = 3, SOR_KEZ = 1;
const DEPO = 'sonsaniye-sayac', IZ = 'shootla-sayac', KAPALI = 'shootla-sayac-kapali', SORU = 'shootla-sayac-soru', iki = n => String(n).padStart(2, '0'), gunMu = g => typeof g == 'string' && /^\d{4}-\d\d-\d\d$/.test(g) && !isNaN(Date.parse(g)), n0 = v => Number.isFinite(+v) && +v > 0 ? Math.min(UST, Math.floor(+v)) : 0;
export const gunu = (d = new Date()) => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
/** b gününden a gününe kaç gün var */
export const fark = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
const once = (g, n) => new Date(Date.parse(g) - n * 864e5).toISOString().slice(0, 10);
/** izin: 'evet', 'hayir' ya da '' (cevap yok: hiçbir şey sayılmaz), soru: kaç kez soruldu, kur: kurulum günü ('' bilinmiyor), gon: bir daha sayılmayacak günler, istek: son isteğin günü, gun: {gün: [maç, teklif, izlenen]} */
export function topla(v) {
  if (!v || typeof v != 'object') v = {}; const gun = {};
  for (const g of Object.keys(v.gun && typeof v.gun == 'object' ? v.gun : {}).filter(gunMu).sort().slice(-YAS - 2)) { const x = v.gun[g]; if (Array.isArray(x)) { const c = n0(x[1]); gun[g] = [n0(x[0]), c, Math.min(c, n0(x[2]))]; } }
  return {v: 1, kur: gunMu(v.kur) ? v.kur : '', gon: Array.isArray(v.gon) ? v.gon.filter(gunMu).slice(-60) : [], istek: gunMu(v.istek) ? v.istek : '', gun, izin: v.kapali === true ? 'hayir' : ['evet', 'hayir'].includes(v.izin) ? v.izin : '', soru: Math.min(SOR_KEZ, n0(v.soru))};
}
/** Soru şimdi gelebilir mi (sakinlik ve bölge ayrıca bakılır) */
export const sorulur = (d, mac) => !d.izin && d.soru < SOR_KEZ && mac >= SOR_MAC;
/** Bitmiş günler: bugün ve (saat oynatıldıysa) gelecek girmez */
const biten = (d, bugun) => Object.keys(d.gun).filter(g => g < bugun).sort();
export const secim = (d, bugun) => biten(d, bugun).filter(g => d.gun[g][0] && fark(bugun, g) <= YAS && !d.gon.includes(g)).slice(-SAKLA);
/** Günde bir istek. Batıya uçan ya da saati bir gün geri alan beklesin; çok ileri bir tarih ise bozuk saatten kalmadır */
export const istekOlur = (d, bugun) => !d.istek || d.istek < bugun || fark(d.istek, bugun) > 1;
export const govde = (d, L, surum) => ({surum, gunler: L.map(g => { const n = d.kur ? fark(g, d.kur) : -1, [mac, teklif, izlenen] = d.gun[g]; return {kurulum: n < 0 ? g : d.kur, gun: Math.max(-1, n), mac, teklif, izlenen}; })});

/* ---------- durum ---------- */
let d = null, I = null, tekGun = '', yolda = false, bekle = 0, sakin = 0, dugme = null, panel = null, soruldu = false;
const oku = k => { try { return localStorage.getItem(k); } catch { return null; } }, json = m => { try { return JSON.parse(m); } catch { return null; } };
function yaz() { const m = JSON.stringify(d); if (!kaydet(DEPO, m)) return false; try { localStorage.setItem(IZ, ozet(m)); } catch {} return true; }
const telefonaYaz = () => { try { d.izin == 'hayir' ? localStorage.setItem(KAPALI, '1') : localStorage.removeItem(KAPALI); if (d.soru) localStorage.setItem(SORU, d.soru); } catch {} };
function ac() {
  const ham = oku(DEPO), v = json(ham), iz = oku(IZ), b = gunu(), var_ = v?.v === 1; d = topla(var_ ? v : null);
  if (var_ ? iz !== ozet(ham) : iz) { d.gun = {}; d.gon = [...d.gon, ...Array.from({length: YAS + 1}, (_, i) => once(b, YAS - i))].slice(-60); }      // yedekten dönmüş
  if (oku(KAPALI)) d.izin = 'hayir'; d.soru = Math.min(SOR_KEZ, Math.max(d.soru, n0(oku(SORU)))); if (d.izin != 'evet') d.gun = {};
  if (var_ || iz || d.izin) { telefonaYaz(); yaz(); }      // hiç sorulmamış oyuncuda hiçbir şey yazılmaz
}
function cevap(evet) { d.izin = evet ? 'evet' : 'hayir'; if (evet) d.kur ||= gunu(); else d.gun = {}; telefonaYaz(); yaz(); dilYenile(); }
const onayli = () => ['REQUIRED', 'OBTAINED'].includes(I.bolge());
function say(i, g = gunu()) { if (!d || d.izin != 'evet' || onayli() || d.gon.includes(g)) return ''; const x = d.gun[g] ||= [0, 0, 0]; if (x[i] < (i == 2 ? x[1] : UST)) x[i]++; yaz(); return g; }
export const mac = () => { say(0); };
export const teklif = () => { tekGun = say(1); };
/** Gece yarısını geçen teklif, çıktığı güne yazılır */
export const tamam = () => { if (tekGun && d.gun[tekGun]) say(2, tekGun); tekGun = ''; };

/* ---------- gönderme ---------- */
const uygun = () => d.izin == 'evet' && !document.hidden && navigator.onLine !== false && I.bolge() == 'NOT_REQUIRED' && I.sakin();
async function yolla() {
  const hazir = () => { const b = gunu(); return istekOlur(d, b) && secim(d, b).length; }; if (yolda || Date.now() < bekle || !hazir()) return; yolda = true;
  const an = Date.now(), yer = await I.bolgeSor().catch(() => ''); if (yer != 'NOT_REQUIRED') bekle = Date.now() + 6e5; if (yer != 'NOT_REQUIRED' || !uygun() || !hazir()) { yolda = false; return; }
  const b = gunu(), L = secim(d, b), m = JSON.stringify(govde(d, L, YAYIN.surum)), al = biten(d, b).map(g => [g, d.gun[g]]), istek = d.istek;
  const geri = () => { for (const [g, x] of al) { d.gon = d.gon.filter(y => y != g); if (d.izin == 'evet' && !onayli()) d.gun[g] = x; } yaz(); };
  try {
    for (const [g] of al) { delete d.gun[g]; d.gon.push(g); } d.istek = b;
    const indi = yaz() && await kalici(); if (!indi || !uygun() || Math.abs(Date.now() - an) > 6e4) { d.istek = istek; geri(); if (!indi) bekle = Date.now() + 6e5; return; }      // hiçbir şey çıkmadı
    const k = new AbortController(), z = setTimeout(() => k.abort(), 5000);
    // text/plain: tarayıcı önden ayrı bir izin isteği (preflight) yollamasın. accept-language: tarayıcı telefonun dilini kendiliğinden eklemesin
    try { const c = await fetch(YAYIN.sayac, {method: 'POST', body: m, headers: {'content-type': 'text/plain', 'accept-language': 'en'}, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'error', signal: k.signal}); if (c.status == 503) geri(); } catch {} finally { clearTimeout(z); }
  } finally { yolda = false; }
}

/* ---------- soru ---------- */
export const soruAcik = () => !!panel;
const tus = e => { e.stopImmediatePropagation(); if (e.key == 'Escape') soruKapat(); };
function soruKapat() { if (!panel) return; removeEventListener('keydown', tus, true); panel.remove(); panel = null; }
function sor() {
  soruldu = true; d.soru++; telefonaYaz(); yaz(); const acildi = performance.now(), dugme_ = c => `<button class="ikinci" data-c="${c}">${t('sayac.' + c)}</button>`;
  panel = document.createElement('div'); panel.id = 'pSayac'; panel.className = 'ortu'; panel.innerHTML = `<section class="panel" role="dialog" aria-modal="true" aria-labelledby="sayacSor" aria-describedby="sayacNe"><h2 id="sayacSor">${t('sayac.sor')}</h2><p id="sayacNe">${t('sayac.ne')}</p><div class="sira">${dugme_('evet')}${dugme_('hayir')}</div>${adresMi(YAYIN.gizlilik) ? `<button class="bag">${t('ayar.gizlilik')}</button>` : ''}</section>`;
  panel.addEventListener('click', e => { if (performance.now() - acildi < 600) return; const b = e.target.closest('button'); if (b && !b.dataset.c) { b.blur(); window.open(YAYIN.gizlilik, '_blank'); } else if (b) { cevap(b.dataset.c == 'evet'); soruKapat(); } else if (e.target == panel) soruKapat(); });      // panel açılırken inen parmak cevap sayılmasın
  document.activeElement?.blur?.(); document.body.append(panel); addEventListener('keydown', tus, true);
}
const sorma = () => !soruldu && sorulur(d, I.mac()) && I.bolge() == 'NOT_REQUIRED' && !document.hidden && I.sakin() && !I.baskaSoru();
function bak() {
  if (panel && !(I.sakin() && I.bolge() == 'NOT_REQUIRED')) soruKapat();      // davet bağlantısı gibi başka bir şey açıldı
  if (dugme.hidden != onayli()) dugme.hidden = onayli(); if (onayli() && Object.keys(d.gun).length) { d.gun = {}; yaz(); }
  const s = sorma(); sakin = s || uygun() ? sakin + 1 : 0; if (sakin >= 2) { sakin = 0; if (s) sor(); else yolla(); }
}

export function dilYenile() { if (!dugme) return; dugme.textContent = t(d.izin == 'evet' ? 'ayar.sayacAcik' : 'ayar.sayacKapali'); dugme.setAttribute('aria-pressed', d.izin == 'evet'); }
export function sayacKur(iste) {
  if (!YEREL || !/^https:\/\/\S+$/.test(YAYIN.sayac || '')) return; I = iste; ac();
  dugme = document.createElement('button'); dugme.id = 'ayarSayac'; dugme.className = 'ikinci'; dilYenile(); document.getElementById('ayarNasil').parentElement.before(dugme);
  dugme.addEventListener('click', () => { dugme.blur(); cevap(d.izin != 'evet'); });
  setInterval(bak, 2000);
}
/** Denemeler için */
export const durum = () => d;
