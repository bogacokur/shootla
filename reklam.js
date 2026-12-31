/* Reklam: AdMob (@capacitor-community/admob 9.1.2). Üstte saf kararlar (node'da denenir), ortada AdMob uyarlaması, altta teklif kartı.
   Tarayıcıda (YEREL false) hiçbir şey yapmaz: macSonu() kartı hemen açtırır, teklif çıkmaz.

     reklamKur({durdur(), surdur(yetim), sakin(), reklamsiz(), elmasVer(n), sessiz()})
     teklifVar({tur, serbest, cilgin, oldu})  süre bittiğinde +10 sn teklif edilebilir mi      teklifAc(puan) -> söz: true ise oyun uzar
     macSonu(uzatildi, f)                     biten maçı sayar, sırası geldiyse reklamı gösterir, sonra f() sonuç kartını açar. Reklam yoksa f() HEMEN çalışır
     elmasHakki()  elmasIzle()                dükkandaki 1 elmas                             reklamDinle(f)  bir şey değişti
     gercekVar()                              bu cihazda reklam hiç yüklendi mi (reklamsiz satışı buna bakar)

   EKLENTİNİN GERÇEK DAVRANIŞI (Swift kaynağından; sahte-admob.js aynısını yapar)
     showRewardVideoAd   ödül kazanılınca çözülür, sonra 'Reward' olayı, reklam kapanınca 'Dismissed'. Ödülsüz kapanırsa REWARDED_AD_CANCELLED ile reddedilir, ardından 'Dismissed' yine gelir
     showInterstitial    açılınca hemen çözülür, bitişi yalnız 'interstitialAdDismissed' söyler. Pencere bulamazsa ne çözülür ne reddedilir
     olaylar             initialize() çağrılmadan gelmez. Reklam bir saatte eskir; ödüllüde eklenti bunu denetlemez
     isTesting           iPhone'da geçiş reklamı için Android'in deneme kimliğini koyar. O yüzden isTesting yerine Google'ın iPhone deneme kimlikleri doğrudan verilir */
import {YEREL, ORTAM, eklenti} from './kopru.js';
import {YAYIN} from './yayin.js';
import {kaydet} from './sekme.js';
import {t} from './dil.js';
import * as Sayac from './sayac.js';

/* ---------- kararlar: saf ---------- */
export const BEDAVA = 2, ARA = 120e3, ELMAS_GUN = 3, UZAT = 10, OMUR = 55 * 60e3;
const n0 = v => Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : 0, iki = n => String(n).padStart(2, '0');
export const gunu = (d = new Date()) => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
/** Bozuk kaydı da tanır. mac: biten maç, son: son reklamın anı, elmas: {gun, n}, gercek: reklam hiç yüklendi mi, istek: UMP en son reklam istemeye izin vermiş miydi */
export function topla(v) {
  if (!v || typeof v != 'object' || Array.isArray(v)) v = {}; const e = v.elmas || {}, g = /^\d{4}-\d\d-\d\d$/.test(e.gun) ? e.gun : '';
  return {mac: n0(v.mac), son: n0(v.son), elmas: {gun: g, n: g ? Math.min(ELMAS_GUN, n0(e.n)) : 0}, gercek: v.gercek === true, istek: v.istek === true};
}
/** d.mac: az önce biten maç da sayılmış olarak */
export const macSonuOlur = (d, {reklamsiz, uzatildi, simdi}) => !reklamsiz && !uzatildi && d.mac > BEDAVA && simdi - d.son >= ARA;
/** Hak yalnız ileri giden günle yenilenir: saat geri alınırsa eski gün sürer */
export const elmasHak = (e, gun) => gun > e.gun ? ELMAS_GUN : Math.max(0, ELMAS_GUN - e.n);
/** Yanlış ileri saatle izlenmişse hak o güne kadar kilitli kalmasın: bugün biter, yarın açılır (bir iki gün, saat dilimi değişmiştir) */
export const elmasGun = (e, gun) => Date.parse(e.gun) - Date.parse(gun) > 2 * 864e5 ? {gun, n: ELMAS_GUN} : e;
export const elmasIsle = (e, gun) => gun > e.gun ? {gun, n: 1} : {gun: e.gun, n: e.n + 1};
/** +10 sn yalnız ana kipte, oyun başına bir kez */
export const teklifOlur = ({tur, serbest, cilgin, oldu}) => tur == 'oyun' && !serbest && !cilgin && !oldu;
/** iPhone'da kişiye özel reklam ancak hem izleme izni hem gizlilik onayı tamamsa; Android'de izleme izni yoktur, yalnız onay formunda alınmış izinle (OBTAINED). Avrupa'da ayrıntıyı (TCF) Google'ın kendisi okur */
export const npaMi = (att, izin, ortam = 'ios') => !(ortam == 'ios' ? att == 'authorized' && ['OBTAINED', 'NOT_REQUIRED'].includes(izin?.status) : izin?.status == 'OBTAINED');

/* ---------- AdMob ---------- */
const GOOGLE = {ios: {gecis: 'ca-app-pub-3940256099942544/4411468910', odullu: 'ca-app-pub-3940256099942544/1712485313'}, android: {gecis: 'ca-app-pub-3940256099942544/1033173712', odullu: 'ca-app-pub-3940256099942544/5224354917'}};
/** Yalnız bu telefon türünün ayarı açıkça yayin: true derse kendi kimliklerimiz kullanılır */
const GERCEK = YAYIN.reklam?.[ORTAM]?.yayin === true, kimlik = tur => (GERCEK ? YAYIN.reklam : GOOGLE)[ORTAM]?.[tur];
const IS = {odullu: ['prepareRewardVideoAd', 'showRewardVideoAd'], gecis: ['prepareInterstitial', 'showInterstitial']};
const ACILMA = 6, EN_UZUN = 180;      // sn: reklam bu sürede görünmezse vazgeçilir; hiç kapanmazsa oyun serbest kalır
const DEPO = 'sonsaniye-reklam', bekle = ms => new Promise(r => setTimeout(r, ms));
const sureli = (s, sn) => { let z; return Promise.race([s, new Promise((_, r) => { z = setTimeout(() => r(Error('sure')), sn * 1000); })]).finally(() => clearTimeout(z)); };
let d = topla(null), P = null, I = null, izin = null, att = '', basladi = null, acik = null, soruldu = false, sorulanMac = -1, bakan = null, bakildi = 0;
const hazir = {odullu: null, gecis: null}, yuk = {}, saat = {}, hata = {odullu: 0, gecis: 0}, dinleyen = [];
const yaz = () => kaydet(DEPO, JSON.stringify(d)), haber = () => { for (const f of dinleyen) try { f(); } catch (e) { console.error(e); } };
export const reklamDinle = f => { dinleyen.push(f); }, gercekVar = () => d.gercek;
const taze = tur => { const h = hazir[tur], y = h && Date.now() - h.t; if (h && (y < 0 || y > OMUR)) hazir[tur] = null; return !!hazir[tur]; };
const hazirMi = tur => { const h = taze(tur) && !acik; if (!h) yukle(tur); return h; };
/** UMP cevap vermediyse son bilinen izin geçerlidir; deneme kimlikleriyle izin aranmaz */
const istekVar = () => izin ? !!izin.canRequestAds : !GERCEK || d.istek;

/** Başarısız denemeden sonraki bekleme (saat) boyunca kim sorarsa sorsun yeni istek gitmez. Reklam ekrandayken aynı tür yüklenmez: eklenti kapanışta kimliği aynı olan yenisini de siler */
async function yukle(tur) {
  if (!P || !basladi || yuk[tur] || saat[tur] || acik?.tur == tur || taze(tur) || !istekVar() || !kimlik(tur) || tur == 'gecis' && (I.reklamsiz() || d.mac < 1)) return;
  yuk[tur] = true; let oldu = false;
  try { await basladi; const id = kimlik(tur), r = await sureli(P[IS[tur][0]]({adId: id, npa: npaMi(att, izin, ORTAM)}), 60); hazir[tur] = {id: r?.adUnitId || id, t: Date.now()}; oldu = true; hata[tur] = 0; if (!d.gercek) { d.gercek = true; yaz(); } } catch {}
  yuk[tur] = false; if (!oldu) saat[tur] = setTimeout(() => { saat[tur] = 0; yukle(tur); }, Math.min(600, 30 * 2 ** hata[tur]++) * 1000); haber();
}
const hemen = () => { for (const tur in saat) { clearTimeout(saat[tur]); saat[tur] = 0; } };
const yukleHepsi = () => { yukle('odullu'); yukle('gecis'); };

/** Uygulamanın üstünde bir şey (reklam, izin ekranı) açıkken oyunu durdurur; hangi yoldan biterse bitsin bir kez serbest bırakır */
function perde(tur, yetim = false) {
  const a = acik = {tur, yetim, odul: false, goruldu: 0, sn: 0}; a.soz = new Promise(r => { a.coz = r; }); I.durdur(); if (tur == 'izin') { ortu.lastElementChild.textContent = t('reklam.bekle'); ortu.hidden = false; }
  a.sayac = setInterval(() => { if (document.hidden) return; a.sn++; if (!a.goruldu && a.sn >= ACILMA) birak(a, 'olmadi'); else if (a.sn >= EN_UZUN) birak(a); }, 1000); return a;
}
function gorundu(a) { if (a.goruldu) return; a.goruldu = Date.now(); if (a.tur != 'izin') { d.son = Date.now(); yaz(); } }
function birak(a, sonuc = a.odul ? 'odul' : 'kapandi') {
  if (a !== acik) return; acik = null; clearInterval(a.sayac); if (a.goruldu && a.tur != 'izin') { d.son = Date.now(); yaz(); }
  ortu.hidden = true; I.surdur(a.yetim); a.coz(sonuc); if (a.tur != 'izin') setTimeout(() => yukle(a.tur), 400); haber();
}
/** Ödül olayı kapanıştan hemen sonra da gelebilir: kısa beklenir */
const kapandi = a => { if (a) setTimeout(() => birak(a), a.odul || a.tur != 'odullu' ? 0 : 250); };
function goster(tur) {
  if (!hazirMi(tur)) return Promise.resolve('olmadi'); const h = hazir[tur], a = perde(tur); hazir[tur] = null; haber();
  Promise.resolve(P.setApplicationMuted?.({muted: I.sessiz()})).catch(() => {});
  P[IS[tur][1]]({adId: h.id}).then(() => { if (tur == 'odullu') a.odul = true; else gorundu(a); }, e => { if (e?.code == 'REWARDED_AD_CANCELLED') kapandi(a); else birak(a, 'olmadi'); });
  return a.soz;
}
function dinle() {
  const on = (ad, f) => { try { Promise.resolve(P.addListener(ad, f)).catch(() => {}); } catch (e) { console.error(e); } };
  for (const [tur, k] of [['odullu', 'onRewardedVideoAd'], ['gecis', 'interstitialAd']]) {
    const su = () => acik?.tur == tur ? acik : null;
    on(k + 'Showed', () => { gorundu(su() || (acik ? acik : perde(tur, true))); });      // vazgeçildikten sonra açılan reklam: oyun altında yürümesin
    on(k + 'Dismissed', () => kapandi(su())); on(k + 'FailedToShow', () => { const a = su(); if (a) birak(a, 'olmadi'); });
  }
  on('onRewardedVideoAdReward', () => { if (acik?.tur == 'odullu') acik.odul = true; });
  // reklam ekrandayken dokunuş bize gelmez: geliyorsa reklam gitmiş ama haberi gelmemiştir
  document.addEventListener('pointerdown', () => { if (acik?.goruldu && Date.now() - acik.goruldu > (acik.tur != 'izin' ? 1500 : acik.form ? 25000 : 8000)) birak(acik); }, true);   // izin formu internetten iner, biraz sürebilir
}

/* ---------- izinler: UMP, sonra izleme izni ----------
   Durum açılışta sessizce sorulur. Form gerekmiyorsa reklam kişiye özel OLMADAN hemen yüklenir ki teklif ilk maçta da çıksın;
   ekran çıkaran sorular (Avrupa formu, izleme izni) ilk maç bittikten sonra, ana sayfa sakinken gelir. */
const formGerek = () => izin?.status == 'REQUIRED' && izin.isConsentFormAvailable;
const soruVar = () => !!P && !soruldu && !acik && d.mac >= 1 && (formGerek() || ORTAM == 'ios' && att == 'notDetermined' && istekVar());
const attBak = async () => { if (ORTAM == 'ios') try { att = (await P.trackingAuthorizationStatus())?.status || ''; } catch { att = ''; } };
function basla() {
  if (basladi || !istekVar()) return;
  // üst sınır T (genç). Asıl ayar AdMob panelinde: oradan daha da düşürülebilir, güncelleme gerekmez
  basladi = sureli(P.initialize({initializeForTesting: !GERCEK, testingDevices: [], tagForChildDirectedTreatment: false, tagForUnderAgeOfConsent: false, maxAdContentRating: 'Teen'}), 15).catch(() => {}); yukleHepsi();
}
const izinBak = () => bakan ||= (async () => {
  bakildi = Date.now(); try { izin = await sureli(P.requestConsentInfo({tagForUnderAgeOfConsent: false}), 20); d.istek = !!izin.canRequestAds; yaz(); } catch {}
  await attBak(); basla(); bakan = null; haber();
})();
/** İnternet sonradan geldiyse izin durumu yeniden sorulur */
const tazele = () => { if (!P) return; if (!izin && Date.now() - bakildi > 60e3) izinBak(); else yukleHepsi(); };
function izinSor() {
  if (!soruVar()) return Promise.resolve(); soruldu = true; sorulanMac = d.mac; const a = perde('izin'); gorundu(a);
  (async () => {
    if (formGerek()) { a.form = true; try { izin = {...izin, isConsentFormAvailable: false, ...await P.showConsentForm()}; d.istek = !!izin.canRequestAds; yaz(); } catch {} a.form = false; await bekle(500); }   // iki sistem ekranı üst üste açılmaz
    await attBak(); if (acik !== a) soruldu = formGerek(); else if (att == 'notDetermined' && istekVar()) { try { await P.requestTrackingAuthorization(); } catch {} await attBak(); }
    basla(); yukleHepsi();
  })().catch(e => console.error(e)).then(() => birak(a)); return a.soz;
}
/** Sayacın sorusu ekranda mı: günlük ödül onun üstüne açılmasın */
export const soruAcik = Sayac.soruAcik;
export const gizlilikVar = () => izin?.privacyOptionsRequirementStatus == 'REQUIRED';
/** Ayarlardaki düğme: onay yeniden seçilir, eski seçimle yüklenmiş reklam atılır */
export async function gizlilikAc() {
  if (!gizlilikVar() || acik) return; const a = perde('izin'); gorundu(a); try { await P.showPrivacyOptionsForm(); } catch {} birak(a);
  hazir.odullu = hazir.gecis = null; hemen(); bakan = null; await izinBak(); yukleHepsi();
}

/* ---------- oyunun sorduğu ---------- */
export const teklifVar = o => !!P && teklifOlur(o) && hazirMi('odullu');
/** Maç sonu reklamı yarım saniye sonra açılır: oyundan ya da "istemem" düğmesinden kalkan parmak yanlışlıkla reklama dokunmasın. O arada altındaki düğmeler de çalışmaz */
function nefes(f) { const o = document.createElement('div'); o.id = 'reklamNefes'; o.style.cssText = 'position:fixed;inset:0;z-index:9999;touch-action:none'; document.body.append(o); setTimeout(() => { o.remove(); f(); }, 500); }
export function macSonu(uzatildi, f) {
  if (!P) { f(); return; } Sayac.mac(); d.mac++; if (d.son > Date.now()) d.son = Date.now(); yaz(); tazele();   // ileri alınmış saat geri gelince reklam sonsuza dek susmasın
  if (macSonuOlur(d, {reklamsiz: I.reklamsiz(), uzatildi, simdi: Date.now()}) && hazirMi('gecis')) nefes(() => document.hidden ? f() : goster('gecis').then(f));
  else { f(); if (d.mac > BEDAVA) izinSor(); }      // ana sayfaya hiç dönmeyen oyuncuya izin, sonuç kartı açıkken sorulur
}
const gunDuzelt = () => { const e = elmasGun(d.elmas, gunu()); if (e !== d.elmas) { d.elmas = e; yaz(); } };
export const elmasHakki = () => !P ? null : gunDuzelt() || {n: elmasHak(d.elmas, gunu()), hazir: hazirMi('odullu')};
export async function elmasIzle() {
  if (!P) return 'olmadi'; gunDuzelt(); if (!elmasHak(d.elmas, gunu())) return 'olmadi'; const s = await goster('odullu');
  if (s == 'odul') { d.elmas = elmasIsle(d.elmas, gunu()); yaz(); I.elmasVer(1); haber(); } return s;
}

/* ---------- teklif kartı ---------- */
export const FILM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.500" y="4" width="19" height="16" rx="3.500"/><path d="M10 8.500l6 3.500-6 3.500z" fill="currentColor"/></svg>';
let kart = null, ortu = null, karar = null, durum = '';
function kartCiz() {
  const q = s => kart.querySelector(s), y = durum == 'olmadi'; q('h2').textContent = t('reklam.sureBitti'); q('#tekIzle').hidden = y; q('p').textContent = t(y ? 'reklam.acilmadi' : 'reklam.uzat');
  q('#tekIzle').innerHTML = `<i>${FILM}</i><span>${t('oyun.sn', {n: UZAT})}</span>`; q('#tekIzle').setAttribute('aria-label', t('reklam.uzat')); q('#tekGec').textContent = t('reklam.gec');
}
export function teklifAc() {
  return new Promise(coz => {
    const bitti = v => { if (!karar) return; karar = null; kart.hidden = true; if (v) Sayac.tamam(); coz(v); }, acildi = performance.now();
    karar = async evet => {
      if (acik || performance.now() - acildi < 350) return; if (!evet) { bitti(false); return; }      // son şutun parmağı düğmeye basmasın
      kart.hidden = true; const s = await goster('odullu'); if (s == 'olmadi') { durum = 'olmadi'; kartCiz(); kart.hidden = false; } else bitti(s == 'odul');
    };
    durum = ''; kartCiz(); kart.hidden = false; Sayac.teklif();
  });
}
/** Klavye: evet | hayır */
export const teklifTus = evet => { if (!kart?.hidden) karar?.(evet && !durum); };
export function dilYenile() { if (kart && !kart.hidden) kartCiz(); const g = document.getElementById('ayarGizli'); if (g) g.textContent = t('reklam.gizlilik'); Sayac.dilYenile(); }

export function reklamKur(iste) {
  if (!YEREL) return; I = iste; P = eklenti('AdMob'); if (!P) return; try { d = topla(JSON.parse(localStorage.getItem(DEPO))); } catch {}
  kart = document.createElement('div'); kart.id = 'pTeklif'; kart.className = 'ortu'; kart.hidden = true; kart.innerHTML = '<section class="panel" role="dialog"><h2></h2><p></p><button id="tekIzle" class="ana"></button><button id="tekGec" class="ikinci"></button></section>'; document.body.append(kart);
  ortu = document.createElement('div'); ortu.id = 'izinPerde'; ortu.className = 'ortu'; ortu.hidden = true; ortu.innerHTML = '<b class="kon"></b>'; document.body.append(ortu);
  kart.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { b.blur(); karar?.(b.id == 'tekIzle'); } });
  const g = document.createElement('button'); g.id = 'ayarGizli'; g.className = 'ikinci'; g.hidden = true; g.textContent = t('reklam.gizlilik'); document.getElementById('ayarNasil').parentElement.before(g); g.addEventListener('click', () => { g.blur(); gizlilikAc(); }); reklamDinle(() => { g.hidden = !gizlilikVar(); });
  let bolge = '';      // sayaç yollamadan önce bölgeyi yeniden sorar (yolculuk). Reklamın kendi izin akışına dokunmaz
  Sayac.sayacKur({mac: () => d.mac, baskaSoru: () => soruVar() || d.mac <= sorulanMac, sakin: () => !acik && I.sakin(), bolge: () => bolge || izin?.status || '', bolgeSor: async () => { const s = (await sureli(P.requestConsentInfo({tagForUnderAgeOfConsent: false}), 20))?.status || ''; bolge = s == 'NOT_REQUIRED' ? '' : s; return s; }});
  dinle(); izinBak(); let sakin = 0; setInterval(() => { sakin = soruVar() && I.sakin() && !Sayac.soruAcik() ? sakin + 1 : 0; if (sakin >= 2) { sakin = 0; izinSor(); } }, 1000);
  setInterval(tazele, 300e3); addEventListener('online', () => { bakildi = 0; hemen(); tazele(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) tazele(); });
}
/** Denemeler için */
export const bak = () => ({d, izin, att, acik: acik?.tur || '', odullu: !!hazir.odullu, gecis: !!hazir.gecis});
