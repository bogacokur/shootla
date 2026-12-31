/* Satın alma: @capgo/native-purchases 9.0.2 (StoreKit 2). Elmas paketleri, "Reklamları kaldır", "Satın almaları geri yükle" ve elmas sayfası.
   Tarayıcıda (YEREL false) hiçbir şey kurmaz. Fiyat hep mağazanın yazısıdır; yıldız ve güç satılmaz.

     satisKur({tazele(), kutla(), bildir(html), ses, titre, sesBaslat, yedek?})   yedek: depo.js yedektenDon     satisAc()   satisAcik()   dilYenile()

   PARA GÜVENLİĞİ
     1. Elmas ve işlem kimliği tek yazmada kayda girer (F.satinAl), kalıcı depoya inince mağazaya "bitti" denir. Arada kapanırsa: kayda girmediyse mağaza açılışta
        işlemi yeniden verir, girdiyse kimliği listededir, yalnız kapatılır. Hiçbir sırada iki kez ya da eksik elmas olmaz.
     2. Eklenti işlemi KENDİ KAPATMAMALI: capacitor ayarında plugins.NativePurchases.autoFinishTransactions = false ŞART. Eklenti, sayfa açılmadan dinlemeye başlar;
        ayar olmazsa onaylanan ya da yarım kalan işlemi bize haber gitmeden kapatabilir. configure() yalnız ikinci emniyettir.
     3. Silip kurma. Mağaza geçmişi (iOS 18+, SKIncludeConsumableInAppPurchaseHistory) bitmiş elmas paketlerini de sayar. Kural: bir KURULUM bir kaydı ilk kez görünce geçmişe
        bir kez bakılır, o kaydın listesinde olmayan ve iade edilmemiş her paket verilir.
          yedek döndüyse   liste de döner: yalnız yedekten SONRA alınanlar gelir, harcanmış elmas geri gelmez.
          yedek yoksa      liste boştur: alınan her elmas gelir. Harcananla açılan sahalar da kayıtla birlikte gittiği için bu fazladan elmas değildir.
          olağan açılış    geçmişe bakılmaz: aynı Apple hesabındaki ikinci telefonun aldığı paket buraya kendiliğinden eklenmez.
        Kurulum işareti localStorage'daki 'shootla-kurulum'dur; bilerek sonsaniye* değildir ki yedeğe girmesin. İçinde kaydın numarası durur: kayıt yedekle değişirse yeniden bakılır
        (depo.js de telefon değişince ve yedek yerine konunca bu işareti siler). Yalnız geçmişten gelen kimlikler 'shootla-gecmis'te durur: yeniden gelecekleri için yedeğe engel olmazlar.
        "Satın almaları geri yükle" de geçmişe bakar. */
import {YEREL, ORTAM, eklenti} from './kopru.js';
import {YAYIN} from './yayin.js';
import * as Sekme from './sekme.js';
import {F} from './forma-kayit.js';
import {IKON} from './soyunma.js';
import {t, dilUygula} from './dil.js';
import {elmasHakki, elmasIzle, gercekVar, reklamDinle, FILM} from './reklam.js';

/** Paketler. Mağaza kimliği ve miktar ayardan değişebilir: YAYIN.urun['elmas.kucuk'] = 'kimlik' | {id, elmas} */
const URUN = Object.entries({'elmas.kucuk': 100, 'elmas.orta': 300, 'elmas.buyuk': 800, reklamsiz: 0}).map(([ad, n]) => { const u = YAYIN.urun?.[ad], o = u && typeof u == 'object' ? u : {id: u}; return {ad, id: o.id || ad, elmas: n && (o.elmas || n)}; });
const KURULUM = 'shootla-kurulum', GECMIS = 'shootla-gecmis', DONDU = 'shootla-dondu', PAKET = URUN.filter(u => u.elmas), REKLAMSIZ = URUN.find(u => !u.elmas), bul = id => URUN.find(u => u.id == id);
const sureli = (s, sn) => { let z; return Promise.race([s, new Promise((_, r) => { z = setTimeout(() => r(Error('sure')), sn * 1000); })]).finally(() => clearTimeout(z)); };
const agYok = () => navigator.onLine === false;
let P = null, I = null, fiyat = {}, liste = '', mesgul = '', mesgulZ = 0, not = null, kok = null, sira = Promise.resolve(), soru = null, yarimBitti = false;
/** Mağaza haberiyle, satın alma cevabından bir an önce verilmiş işlemler */
const onden = new Set();
/** İşlemler tek sırada yürür: satın alma cevabı ile mağazanın aynı işlemi haber vermesi çakışmasın */
const siraya = f => sira = sira.then(f).catch(e => console.error('satis', e));

/* ---------- işlemler ---------- */
/** Kayıt telefonun kalıcı deposuna indi mi. sekme.js'teki kalici() sözünü bekler; false ya da hata dönerse işlem kapatılmaz */
async function indi() { try { return await sureli(Promise.resolve(Sekme.kalici?.()), 10) !== false; } catch { return false; } }
async function kapat(i, u) { try { if (ORTAM == 'android' && u.elmas) await P.consumePurchase({purchaseToken: i.purchaseToken}); else await P.finishTransaction({transactionId: ORTAM == 'android' ? i.purchaseToken : String(i.transactionId)}); } catch (e) { console.error('satis kapanmadi', e?.message || e); } }
/** Bu kimlik yalnız geçmişten mi geldi. Kapanmamış işlem geçmişte kalmayabilir (iOS 16/17): o sayılmaz */
function gecmisten(id, evet) { try { const L = JSON.parse(localStorage.getItem(GECMIS)) || []; if (evet != L.includes(id)) localStorage.setItem(GECMIS, JSON.stringify(evet ? [...L, id] : L.filter(x => x != id))); } catch {} }
/** Tek işlem -> 'yeni' | 'eski' | 'olmadi' | 'iade' | '' (bizim değil). gecmis: mağazada zaten kapanmış */
async function isle(i, gecmis = false) {
  const u = bul(i?.productIdentifier); if (!u || !i.transactionId || i.verificationError || i.purchaseState != null && String(i.purchaseState) != '1') return '';
  if (i.revocationDate) { if (!gecmis) await kapat(i, u); return 'iade'; }
  const s = F.satinAl(String(i.transactionId), {elmas: u.elmas, reklamsiz: !u.elmas}); if (s == 'olmadi') return s;
  if (!gecmis) gecmisten(String(i.transactionId), false); else if (s == 'yeni' && yarimBitti) gecmisten(String(i.transactionId), true);
  if (!u.elmas) F.reklamsizYaz(true); if (!gecmis && await indi()) await kapat(i, u); return s;
}
/** Reklamsız hakkı yalnız mağaza açıkça "iade edildi" derse düşer: boş liste (hesaptan çıkılmış, ağ yok) hak götürmez */
function reklamsizBak(L) { const b = L.filter(i => i.productIdentifier == REKLAMSIZ.id && !i.verificationError); if (b.some(i => !i.revocationDate)) F.reklamsizYaz(true); else if (b.length) F.reklamsizYaz(false); }
const isaret = () => { try { return localStorage.getItem(KURULUM); } catch { return null; } };
/** Mağaza geçmişi. hepsi: paketlere de bakılır. Döner: verilen elmas */
async function gecmis(hepsi) {
  const L = (await sureli(P.getPurchases({productType: 'inapp'}), 30))?.purchases || []; reklamsizBak(L); if (!hepsi) return 0; let n = 0;
  for (const i of L) if (bul(i.productIdentifier)?.elmas && await isle(i, true) == 'yeni') n += bul(i.productIdentifier).elmas;
  if (await indi()) try { localStorage.setItem(KURULUM, F.kayitNo(F.kayitNo() || Math.random().toString(36).slice(2, 12))); } catch {} return n;
}
/** Yarım kalan işlemler */
async function yarim() { let n = 0; yarimBitti = false; for (const i of (await sureli(P.getUnfinishedTransactions(), 30))?.transactions || []) if (await isle(i) == 'yeni') n += bul(i.productIdentifier).elmas; yarimBitti = true; return n; }
function geldi(n, metin = t('satis.geldi', {n})) { I.tazele(); if (n) I.bildir(metin); ciz(); }

/* ---------- satın alma ---------- */
const metni = o => t((o.k.includes('.') ? '' : 'satis.') + o.k, o.v);
/** Elmas sayfası kapatılmışsa sonuç oyunun kendi bildirimiyle söylenir */
function yaz_(k, tur = '', v) { const o = {k, tur, v}; if (satisAcik()) not = o; else I.bildir(metni(o)); ciz(); }
function mesgulYap(ad) { mesgul = ad; clearTimeout(mesgulZ); if (ad) mesgulZ = setTimeout(() => { mesgul = ''; not = null; ciz(); }, 120e3); ciz(); }   // mağaza hiç cevap vermezse düğmeler kilitli kalmasın; ödeme yine kendiliğinden işlenir
function kutla(u) { if (!satisAcik()) { I.ses.ac(); geldi(1, t(u.elmas ? 'satis.geldi' : 'satis.reklamsizVar', {n: u.elmas})); return; } I.ses.ac(); I.titre([20, 30, 50]); I.kutla(); I.tazele(); yaz_(u.elmas ? 'geldi' : 'reklamsizVar', 'iyi', {n: u.elmas}); const c = kok.querySelector('#satVar'); c.classList.remove('z'); void c.offsetWidth; c.classList.add('z'); }
async function al(u) {
  if (mesgul) return; if (agYok()) { yaz_('internet', 'kotu'); I.ses.hayir(); return; }
  I.sesBaslat(); I.ses.dugme(); not = {k: 'isleniyor'}; mesgulYap(u.ad); let i = null;
  try { i = await P.purchaseProduct({productIdentifier: u.id, productType: 'inapp', quantity: 1, isConsumable: false, autoAcknowledgePurchases: false}); }
  catch (e) {
    mesgulYap(''); const m = `${e?.code || ''} ${e?.message || e}`; I.ses.hayir();
    if (/pending/i.test(m)) yaz_('bekliyor'); else if (/cancel/i.test(m)) yaz_('iptal'); else if (agYok()) yaz_('internet', 'kotu'); else if (/cannot find product|PRODUCT_NOT_FOUND/i.test(m)) yaz_('yok', 'kotu'); else yaz_('olmadi', 'kotu'); return;
  }
  siraya(async () => { const s = await isle(i), az = onden.delete(String(i?.transactionId)); mesgulYap(''); if (s == 'yeni' || s == 'eski' && (az || !u.elmas)) kutla(u); else if (s == 'eski') yaz_('zatenVar'); else yaz_(s == 'olmadi' ? 'kayit' : 'olmadi', 'kotu'); });
}
/** Yedek, oynanmış bir kaydın yerine geçmeden önce sorulur. Sayfa kapanırsa cevap hayırdır */
function sor(n) { if (!satisAcik()) return Promise.resolve(false); clearTimeout(mesgulZ); return new Promise(r => { soru = r; not = {k: 'yedekSor', v: {n}, sor: true}; ciz(); }); }
function cevapla(evet) { const r = soru; if (!r) return; soru = null; not = {k: 'isleniyor'}; mesgulYap('geri'); r(evet); }
async function geriYukle() {
  if (mesgul) return; I.ses.dugme(); if (agYok()) { yaz_('internet', 'kotu'); return; } not = {k: 'isleniyor'}; mesgulYap('geri'); let hata = '';
  try { await P.restorePurchases(); } catch { hata = agYok() ? 'internet' : 'geriIptal'; }      // hata yazısı telefonun dilindedir, vazgeçme ayırt edilemez. Vazgeçse de telefondaki bilgiye bakılır
  if (I.yedek && await I.yedek(sor).catch(() => '') == 'dondu') return;      // daha çok oynanmış kopya yerine kondu, sayfa yenileniyor: geçmişe açılışta bakılır
  siraya(async () => {
    const once = F.reklamsiz(); let n = 0; try { n = await yarim() + await gecmis(true); } catch { hata ||= 'yok'; }
    mesgulYap(''); if (n) { I.ses.ac(); I.kutla(); yaz_('geldi', 'iyi', {n}); } else if (F.reklamsiz()) { yaz_('geriYuklendi', 'iyi'); if (!once) I.ses.ac(); } else yaz_(hata || 'geriYok', hata == 'yok' || hata == 'internet' ? 'kotu' : ''); I.tazele();
  });
}
async function urunler() {
  if (liste == 'bekle') return; liste = 'bekle'; ciz();
  try { const r = await sureli(P.getProducts({productIdentifiers: URUN.map(u => u.id), productType: 'inapp'}), 20); fiyat = {}; for (const p of r?.products || []) if (bul(p.identifier) && p.priceString) fiyat[bul(p.identifier).ad] = p.priceString; liste = PAKET.some(u => fiyat[u.ad]) ? 'hazir' : 'yok'; }
  catch (e) { liste = agYok() || e?.message == 'sure' ? 'internet' : 'yok'; } ciz();
}

/* ---------- elmas sayfası ---------- */
/** Paketin resmi: küçükte bir, ortada üç, büyükte altı elmas */
const YER = [[[24, 24, 1]], [[14, 27, .8], [35, 28, .75], [25, 18, 1]], [[10, 30, .7], [38, 31, .7], [15, 18, .7], [34, 17, .75], [24, 13, .7], [24, 28, 1.05]]], TAS = IKON.elmas.replace(/^<svg[^>]*>|<\/svg>$/g, '');
const yigin = n => `<svg viewBox="0 0 48 44" aria-hidden="true" stroke="#1b0f2b" stroke-width="2" stroke-linejoin="round">${YER[n].map(([x, y, s]) => `<g transform="translate(${x - 12 * s} ${y - 12 * s}) scale(${s})">${TAS}</g>`).join('')}</svg>`;
/** Fiyat olduğu gibi yazılır; uzun para birimlerinde küçülür */
const para = ad => { const f = fiyat[ad].replace(/[<>&]/g, ''); return `<span style="font-size:${Math.min(16.5, Math.max(12.5, 108 / f.length))}px${f.length < 10 ? ';white-space:nowrap' : ''}">${f}</span>`; };
function ciz() {
  if (!kok || kok.hidden) return; const q = s => kok.querySelector(s), h = elmasHakki(), b = q('#satReklam'), rs = F.reklamsiz(), dugme = (u, ic) => `<button class="ana sat" data-u="${u.ad}" ${mesgul ? 'disabled' : ''}>${mesgul == u.ad ? '<u class="don"></u>' : ic}</button>`;
  q('#satVar').innerHTML = `<i>${IKON.elmas}</i><b>${F.elmas()}</b>`;
  q('#satPaket').innerHTML = liste == 'hazir' ? PAKET.map((u, i) => fiyat[u.ad] ? `<div class="satKart"><i>${yigin(i)}</i><b>${t('genel.elmas', {n: u.elmas}).replace(' ', '<br>')}</b>${dugme(u, para(u.ad))}</div>` : '').join('') : `<div class="satBos"><p>${t('satis.' + (liste == 'bekle' ? 'yukleniyor' : liste))}</p>${liste == 'bekle' ? '<u class="don"></u>' : `<button class="ikinci" data-is="yenile">${t('satis.yenile')}</button>`}</div>`;
  // reklamla 1 elmas: hak bittiyse yarın yazar, reklam hazır değilse satır hiç görünmez
  b.hidden = !h || h.n && !h.hazir; if (h) { b.disabled = !h.n || !!mesgul; b.innerHTML = `<i>${FILM}</i><span>${t('reklam.elmas')}<small>${h.n ? t('reklam.hak', {n: h.n}) : t('reklam.yarin')}</small></span>`; }
  const kal = q('#satKaldir'); kal.hidden = !rs && !(gercekVar() && fiyat.reklamsiz); if (!kal.hidden) kal.innerHTML = `<span><b>${t(rs ? 'satis.reklamsizVar' : 'satis.reklamsiz')}</b><small>${t('satis.reklamsizNe')}</small></span>${rs ? `<i>${IKON.tamam}</i>` : dugme(REKLAMSIZ, para('reklamsiz'))}`;
  q('#satGeri').disabled = !!mesgul; const n = q('#satNot'); n.textContent = not ? metni(not) : ''; n.className = not?.tur || '';
  if (not?.sor) n.insertAdjacentHTML('beforeend', `<span class="sira"><button class="ikinci" data-is="yedekHayir">${t('satis.yedekHayir')}</button><button class="ana sat" data-is="yedekEvet">${t('satis.yedekEvet')}</button></span>`);
}
export const satisAcik = () => !!kok && !kok.hidden;
export function satisAc() { if (!P || satisAcik()) return; not = null; kok.hidden = false; I.ses.dugme(); if (liste != 'hazir') urunler(); ciz(); }
function kapan() { kok.hidden = true; cevapla(false); not = null; I.ses.dugme(); I.tazele(); }
export function dilYenile() { ciz(); }
async function reklamElmas() { const s = await elmasIzle(); if (s == 'odul') { I.ses.gorev(); I.titre(25); I.tazele(); yaz_('geldi', 'iyi', {n: 1}); } else yaz_(s == 'kapandi' ? 'reklam.yarida' : 'reklam.acilmadi'); }

export function satisKur(iste) {
  if (!YEREL) return; I = iste; P = eklenti('NativePurchases'); if (!P) return; document.body.classList.add('satisli');
  kok = document.createElement('div'); kok.id = 'pElmas'; kok.className = 'ortu'; kok.hidden = true;
  kok.innerHTML = `<section class="panel" role="dialog" data-t-l="satis.baslik"><header><h2 data-t="satis.baslik"></h2><span class="cip" id="satVar"></span></header><p id="satNot" role="status"></p><div id="satPaket"></div><button id="satReklam" class="ikinci" hidden></button><div id="satKaldir" hidden></div><div class="sira"><button id="satGeri" class="ikinci" data-is="geri" data-t="satis.geriYukle"></button><button class="ikinci" data-is="kapat" data-t="genel.kapat"></button></div><p id="satIade" data-t="satis.iade"></p></section>`;
  document.body.append(kok); dilUygula(kok);
  kok.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) { if (e.target == kok) kapan(); return; } b.blur(); if (b.dataset.u) al(URUN.find(u => u.ad == b.dataset.u)); else if (b.id == 'satReklam') reklamElmas(); else if (b.dataset.is) ({kapat: kapan, geri: geriYukle, yenile: () => { I.ses.dugme(); urunler(); }, yedekEvet: () => { I.ses.dugme(); cevapla(true); }, yedekHayir: () => { I.ses.dugme(); cevapla(false); }})[b.dataset.is](); });
  kok.addEventListener('touchmove', e => e.stopPropagation());   // sayfa kısa ekranda kayabilsin
  addEventListener('keydown', e => { if (!satisAcik()) return; e.stopImmediatePropagation(); if (e.key == 'Escape') kapan(); }, true);
  const c = document.getElementById('evElmas'); c.setAttribute('role', 'button'); c.tabIndex = 0; c.addEventListener('click', satisAc); reklamDinle(ciz); addEventListener('online', () => { if (satisAcik() && liste != 'hazir') urunler(); });
  /* Mağazanın haberi: başka yerden onaylanan (Ask to Buy), yarım kalan, iade edilen */
  try { Promise.resolve(P.addListener('transactionUpdated', i => siraya(async () => {
    const u = bul(i?.productIdentifier), s = await isle(i); if (s == 'iade' && !u.elmas) { await gecmis(false).catch(() => F.reklamsizYaz(false)); ciz(); } if (s != 'yeni') return; if (mesgul == u.ad) onden.add(String(i.transactionId));
    if (not?.k == 'bekliyor') not = null; if (satisAcik() && !mesgul) { kutla(u); return; } geldi(1, t(u.elmas ? 'satis.geldi' : 'satis.reklamsizVar', {n: u.elmas}));
  }))).catch(() => {}); } catch (e) { console.error(e); }
  Promise.resolve(P.configure?.({autoFinishTransactions: false})).catch(() => {});
  siraya(async () => { let n = 0; try { n += await yarim(); } catch (e) { console.error('satis yarim', e?.message || e); } const yeni = isaret() == null || isaret() != F.kayitNo(); n += await gecmis(yeni).catch(() => 0);
    let dondu = false; try { dondu = !!localStorage.getItem(DONDU); localStorage.removeItem(DONDU); } catch {} geldi(n); if (dondu) I.bildir(t('satis.geriYuklendi') + (n ? ' ' + t('satis.geldi', {n}) : '')); });
}
/** Denemeler için */
export const bak = () => ({mesgul, liste, not, sira});
