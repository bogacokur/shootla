/* Uygulamada kaydın kalıcı deposu. Tarayıcıda hiçbir şey yapmaz (YEREL false).

   Oyunun bütün sonsaniye* anahtarları TEK bir kopyada, tek bir sürüm sayısıyla durur. Sürüm her değişiklikte bir artar.
     sayfa       localStorage: oyunun okuduğu yer. shootla-surum: "sürüm|özet"
     asıl depo   Preferences, sırayla yazılan iki yuva: biri yazılırken öteki sağlam kalır
     zincir      ShootlaYedek > Anahtar Zinciri: uygulama silinse de bu telefonda kalır
     bulut       ShootlaYedek > iCloud: her telefonun kendi yuvası vardır, telefonlar birbirinin yedeğini ezmez

   AÇILIŞ KURALI
     1. Bu telefonun kopyaları (iki yuva, sayfa, zincir) okunur. Özeti tutmayan kopya sayılmaz. Sürümü EN BÜYÜK olan kazanır.
     2. Hiçbiri yoksa buluta bakılır; en çok oynanmış (sürümü en büyük) sağlam kopya gelir.
     3. Kazanan kopya BÜTÜN olarak yerine konur. Kopyalar asla karıştırılmaz ve toplanmaz: elmas bu yüzden iki kez verilemez,
        harcanmış elmas da eşyası olmadan geri gelmez. Satın alma işlem kimlikleri aynı kopyada durduğu için onlar da elmasla birlikte döner.
     4. Daha hiç maç bitirmemiş kayıt, bütün satın almalarını içeren bir yedeğe yerini bırakır: iCloud kurulumdan sonra geç gelebilir.
     5. Telefon yedekten kurulmuşsa (kayıt var, Anahtar Zinciri boş: zincir başka telefona taşınmaz) burası yeni bir KURULUMDUR: mağaza geçmişine yeniden bakılır ve
        buradakini kapsayan, daha ileri bir iCloud kopyası varsa o alınır. iPhone yedeği iCloud'daki kopyadan eski olabilir.
     6. Mağaza geçmişinden gelen kimlikler (shootla-gecmis) yedeğe engel değildir: kayıt değişince geçmişe yeniden bakılır, eksik olan yine gelir.
     7. Okunamayan depoya o açılışta yazılmaz. Bozuk kopya varsa yeni sürüm onun sayısından büyük başlar, bozuk yazı shootla-bozuk'ta saklanır.

   await hazirla()         açılışta bir kez, oyun dosyalarından önce (acilis.js)
   await bosalt()          her şey asıl depoya ve zincire yazılana kadar bekler; true: yazıldı. Oyun bunu sekme.js kalici() diye çağırır: satın alma ANCAK bundan sonra kapatılır
   await yedektenDon(sor)  "Satın almaları geri yükle": 'yok', 'vazgecti' ya da 'dondu' (sayfa yenilenir, shootla-dondu işareti kalır). Burada oynanmışsa önce sor(maç) sorulur
   depoDurum()             denemeler ve destek için */
import {YEREL, eklenti} from './kopru.js';
import {aynaKur} from './sekme.js';
const YUVA = ['shootla-kayit-a', 'shootla-kayit-b'], BOZUK = 'shootla-bozuk', SURUM = 'shootla-surum', ON = 'sonsaniye', SEKME = 'sonsaniye-sekme', YEDEK = 'kayit', KURULUM = 'shootla-kurulum', GECMIS = 'shootla-gecmis', DONDU = 'shootla-dondu';
const bekle = ms => new Promise(r => setTimeout(r, ms)), OLMADI = Symbol('olmadi');
/** Yerel tarafa giden hiçbir çağrı oyunu bekletemez: süre dolarsa ya da hata olursa OLMADI döner */
const sureli = (f, ms) => Promise.race([(async () => f())().catch(e => { hatalar.push(String(e?.message || e).slice(0, 80)); return OLMADI; }), bekle(ms).then(() => OLMADI)]);
let P = null, Y = null, S = {}, surum = 0, yazilan = 0, zincirde = 0, buluta = 0, sira = 0, acik = false, kuruldu = false, yazabilir = false, calisan = null, zincirZ = 0, sonZincir = 0, sonBulut = 0, kaynak = '', tasindi = false, ilkMac = 0; const hatalar = [];

/* ---------- kopya: "1|özet|sürüm|zaman|{...}" ---------- */
/** 53 bitlik özet (cyrb53): yarım ya da bozuk yazıyı yakalar, şifre değildir */
export function ozet(s) {
  let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
export function paketle(r, z, d) { const g = `${r}|${z}|${JSON.stringify(d)}`; return `1|${ozet(g)}|${g}`; }
export function coz(m) {
  const p = typeof m == 'string' && /^1\|([0-9a-z]+)\|((\d+)\|(\d+)\|(\{[\s\S]*\}))$/.exec(m); if (!p || ozet(p[2]) !== p[1]) return null;
  try { const h = JSON.parse(p[5]), d = {}; for (const k in h) if (k.startsWith(ON) && k != SEKME && typeof h[k] == 'string') d[k] = h[k]; return {r: +p[3], z: +p[4], d}; } catch { return null; }
}
const enAzSurum = m => +(/^1\|[^|]*\|(\d{1,15})\|/.exec(m)?.[1] || 0), jsonMu = v => { if (!/^[{[]/.test(v)) return true; try { JSON.parse(v); return true; } catch { return false; } };
const oku = (d, k) => { try { return JSON.parse(d[k]) || {}; } catch { return {}; } }, macSay = d => +oku(d, 'sonsaniye-ilerleme').oyun || 0;
/** Bu kayıttaki işlenmiş satın alma kimlikleri (forma-kayit.js F.satinAl) */
const satinAlinan = d => { const L = oku(d, 'sonsaniye-forma').satin?.islem; return Array.isArray(L) ? L.map(String) : []; };
/** b, a'nın bütün satın almalarını içeriyor mu. Mağaza geçmişinin yeniden vereceği kimlikler sayılmaz (satis.js gecmis) */
const gecmisten = () => { try { const L = JSON.parse(localStorage.getItem(GECMIS)); return Array.isArray(L) ? L : []; } catch { return []; } }, unut = k => { try { localStorage.removeItem(k); } catch {} };
const kapsar = (b, a) => { const L = [...satinAlinan(b), ...gecmisten()]; return satinAlinan(a).every(i => L.includes(i)); };
/** Eldeki kayıt (a) yerini kendiliğinden yedeğe (b) bırakır mı */
const birakir = (a, b) => !macSay(a) && macSay(b) > 0 && kapsar(b, a);
/** Yedekten kurulan telefonda b, a'dan ileride mi */
const ileride = (b, a) => kapsar(b, a) && (macSay(b) > macSay(a) || macSay(b) == macSay(a) && satinAlinan(b).length > satinAlinan(a).length);

/* ---------- sayfanın deposu ---------- */
const damga = () => `${surum}|${ozet(JSON.stringify(sirali(S)))}`, sirali = d => Object.keys(d).sort().map(k => [k, d[k]]);
function sayfadan() {
  const d = {}; let r = 0, tam = false; try {
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(ON) && k != SEKME) d[k] = localStorage.getItem(k); }
    const [a, b] = (localStorage.getItem(SURUM) || '').split('|'); r = +a || 0; tam = !!b && b === ozet(JSON.stringify(sirali(d)));
  } catch { return null; }
  return Object.keys(d).length ? {r, z: 0, d, tam, saglam: Object.values(d).every(jsonMu), kaynak: 'sayfa'} : null;
}
function sayfaya(d) {
  try {
    localStorage.removeItem(SURUM); for (const k of Object.keys(localStorage)) if (k.startsWith(ON) && k != SEKME && !(k in d)) localStorage.removeItem(k);
    for (const k in d) if (localStorage.getItem(k) !== d[k]) localStorage.setItem(k, d[k]); localStorage.setItem(SURUM, damga()); if (Object.keys(d).every(k => localStorage.getItem(k) === d[k])) return;
  } catch {}
  // sayfanın deposu kapalı: oyun boş kayıt görüp iyisinin üstüne yazmasın diye bellekte bir depo verilir
  const m = new Map(Object.entries(d)); Object.defineProperty(window, 'localStorage', {configurable: true, value: {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, key: i => [...m.keys()][i] ?? null, get length() { return m.size; }}});
}

/* ---------- okuma ---------- */
async function yuvaOku(k) { for (let i = 0; i < 2; i++) { const c = await sureli(() => P.get({key: k}), 2500); if (c !== OLMADI) return c?.value ?? null; } return OLMADI; }
/** {zincir: yazı|null, bos: zincir okundu ve boş, bulut: [yazı...]} ya da null: cevap gelmedi */
async function yedekOku(ms) { if (!Y) return null; const c = await sureli(() => Y.oku({anahtar: YEDEK, bekle: ms}), ms + 1500); return c === OLMADI ? null : {zincir: c?.zincir?.deger ?? null, bos: !c?.zincir && c?.zincirOkundu !== false, bulut: (Array.isArray(c?.bulut) ? c.bulut : []).map(b => b?.deger).filter(b => typeof b == 'string')}; }
const enIyi = L => L.reduce((a, b) => !a || b.r > a.r ? b : a, null);       // eşitlikte ilk sıradaki

export async function hazirla() {
  if (!YEREL || acik) return; acik = true; P = eklenti('Preferences'); Y = eklenti('ShootlaYedek');
  const sayfa = sayfadan(), [a, b, y0] = await Promise.all([P ? yuvaOku(YUVA[0]) : OLMADI, P ? yuvaOku(YUVA[1]) : OLMADI, yedekOku(0)]); yazabilir = a !== OLMADI && b !== OLMADI;
  const yuva = [a, b].map((m, i) => { const c = m === OLMADI ? null : coz(m); return c && {...c, yuva: i, kaynak: 'depo'}; }), adaylar = yuva.filter(Boolean);
  // ilk cevap gecikirse bir kez daha beklenir: zincirdeki sağlam kopya, yavaş açılan telefonda yok sayılmasın
  let y = y0; const yerli = !!(adaylar.length || sayfa); if (Y && !y) y = await yedekOku(yerli ? 0 : 2000); tasindi = yerli && !!y?.bos; const z = coz(y?.zincir); if (z) adaylar.push({...z, kaynak: 'zincir'});
  // özeti tutmayan sayfa (yazarken kapanmış): yazıları sağlamsa ve herkesten yeniyse yine alınır, yoksa son sağlam kopyaya dönülür
  if (sayfa?.saglam && (sayfa.tam || !adaylar.length || sayfa.r > enIyi(adaylar).r)) adaylar.push(sayfa);
  // tek kopya sayfadaysa ve bir yazısı bozuksa sağlam yazıları kurtarılır (karıştıracak başka kopya zaten yok)
  if (sayfa && !sayfa.saglam && !adaylar.length) adaylar.push({...sayfa, tam: false, d: Object.fromEntries(Object.entries(sayfa.d).filter(([, v]) => jsonMu(v)))});
  let secilen = enIyi(adaylar);
  const buluttan = L => enIyi((L || []).map(coz).filter(c => c && (birakir(secilen?.d || {}, c.d) || tasindi && secilen && ileride(c.d, secilen.d))).map(c => ({...c, kaynak: 'bulut'})));
  if (y0 && !y.bulut.length && (!secilen || tasindi)) y = {...y, bulut: (await yedekOku(2000))?.bulut || []}; secilen = buluttan(y?.bulut) || secilen; if (tasindi) unut(KURULUM);
  const yazilar = [a, b, y?.zincir].filter(m => typeof m == 'string'), bozuk = yazilar.find(m => !coz(m)) || (sayfa && !sayfa.saglam ? JSON.stringify(sayfa.d) : ''), enUst = Math.max(0, sayfa?.r || 0, ...yazilar.map(enAzSurum));
  S = secilen ? secilen.d : {}; ilkMac = macSay(S); surum = Math.max(secilen?.r || 0, enUst); kaynak = secilen?.kaynak || 'yeni';
  const son = enIyi(yuva.filter(Boolean)); sira = son ? 1 - son.yuva : 0; yazilan = son?.r || 0; zincirde = z?.r || 0;
  if (bozuk && yazabilir) await sureli(() => P.set({key: BOZUK, value: bozuk.slice(0, 200000)}), 2000);
  if (secilen && (kaynak != 'depo' || surum != yazilan)) { if (surum == yazilan) surum++; planla(); if (yazabilir) await sureli(() => calisan, 2500); }     // kurtarılan kopya önce kalıcı depoya, sonra sayfaya
  if (secilen && !(kaynak == 'sayfa' && sayfa.tam && surum == sayfa.r)) sayfaya(S); else if (!secilen) sayfaya({});
  aynaKur(ayna, bosalt); dinle(); kuruldu = true; if (surum && zincirde < surum) planla();       // zincir geride kaldıysa tamamlanır
}

/* ---------- yazma ---------- */
/** Sayfaya yazılamayan anahtar varken sayfanın damgası ilerlemez: eski yazı, kalıcı depodaki yenisinin yerine geçmesin */
const eksik = new Set();
function ayna(k, v) {
  if (!k.startsWith(ON) || k == SEKME) return false; if (S[k] === v) return true; S[k] = v; surum++; try { localStorage.getItem(k) === v ? eksik.delete(k) : eksik.add(k); if (!eksik.size) localStorage.setItem(SURUM, damga()); } catch {}
  planla(); return yazabilir;
}
/** Aynı anda gelen yazışlar tek kopyada gider; yazarken gelen, bir sonrakinde. Yazılamayan yuva yeniden denenir, öteki yuva hep sağlamdır */
function planla() { if (yazabilir && !calisan) calisan = yazici(); if (!zincirZ && Y) zincirZ = setTimeout(() => yedekle(false), Math.max(300, 5000 - (performance.now() - sonZincir))); }
async function yazici() {
  await null; let olmadi = 0;
  while (yazilan < surum && olmadi < 4) { const r = surum, m = paketle(r, Date.now(), S), c = await sureli(() => P.set({key: YUVA[sira], value: m}), 4000); if (c === OLMADI) { olmadi++; await bekle(150 * olmadi); } else { sira ^= 1; yazilan = Math.max(yazilan, r); } }
  calisan = null;
}
/** Zincire en çok 5, buluta en çok 60 saniyede bir; arka plana geçerken hemen */
async function yedekle(hemen) {
  clearTimeout(zincirZ); zincirZ = 0; if (!Y || !surum) return !Y; const simdi = performance.now(), bulut = buluta < surum && (hemen || !sonBulut || simdi - sonBulut > 60000); if (zincirde >= surum && !bulut) return true;
  const r = surum; sonZincir = simdi; if (bulut) sonBulut = simdi; const c = await sureli(() => Y.yaz({anahtar: YEDEK, deger: paketle(r, Date.now(), S), surum: r, bulut}), 4000); if (c === OLMADI || !c?.zincir) { if (bulut && c?.bulut) buluta = Math.max(buluta, r); return false; }
  zincirde = Math.max(zincirde, r); if (bulut && c.bulut) buluta = Math.max(buluta, r); return true;
}
export async function bosalt() {
  if (!kuruldu) return !YEREL; const r = surum, y = yedekle(true); if (yazabilir && yazilan < r && !calisan) planla(); for (let i = 0; i < 3 && calisan && yazilan < r; i++) await calisan; const z = await y; return yazilan >= r || (z && !!Y && zincirde >= r);
}
/** Uygulama arka plana geçiyor: söz beklemeden son kopya hemen yollanır, sayfa her an durabilir */
function arkaPlan() { if (yazabilir && yazilan < surum) { const r = surum, k = YUVA[sira]; sira ^= 1; sureli(() => P.set({key: k, value: paketle(r, Date.now(), S)}), 4000).then(c => { if (c !== OLMADI) yazilan = Math.max(yazilan, r); }); } yedekle(true); }
function dinle() {
  document.addEventListener('visibilitychange', () => { if (document.hidden) queueMicrotask(arkaPlan); }); addEventListener('pagehide', () => queueMicrotask(arkaPlan));
  const A = eklenti('App'); if (!A) return; const ekle = (ad, f) => { try { A.addListener(ad, f)?.catch?.(() => {}); } catch {} };
  ekle('pause', () => setTimeout(arkaPlan, 0)); ekle('resume', gecGelen); if (!macSay(S) || tasindi) for (const sn of [6, 25]) setTimeout(gecGelen, sn * 1000);
}

/* ---------- yedekten dönüş ---------- */
/** Yenilenene kadar eski oyun kaydın üstüne yazamaz. kalici() de "olmadı" der: tam bu arada gelen satın alma kapatılmaz, açılışta yeniden verilir */
async function koy(c, elle) { aynaKur(() => true, async () => false); S = c.d; surum = Math.max(surum, c.r) + 1; kaynak = c.kaynak; planla(); await bosalt(); sayfaya(S); unut(KURULUM); unut(GECMIS); if (elle) try { localStorage.setItem(DONDU, '1'); } catch {} location.reload(); }
const oyunda = () => { const h = window.oyun?.G?.hal; return !!h && h != 'ev'; };
async function gecGelen() {
  const uyar = c => !!c && (birakir(S, c.d) || tasindi && macSay(S) == ilkMac && ileride(c.d, S)); if (macSay(S) && !(tasindi && macSay(S) == ilkMac) || oyunda()) return;
  const y = await yedekOku(0), c = enIyi((y?.bulut || []).map(coz).filter(uyar)); if (uyar(c) && !oyunda()) await koy({...c, kaynak: 'bulut'});
}
/** Oyuncu elle istedi: yalnız DAHA ÇOK oynanmış ve buradaki bütün satın almaları içeren kopya alınır. Aksi halde bir şey değişmez */
export async function yedektenDon(sor) {
  if (!kuruldu) return 'yok'; const uyar = c => !!c && macSay(c.d) > macSay(S) && kapsar(c.d, S), y = await yedekOku(2500), c = enIyi([y?.zincir, ...(y?.bulut || [])].map(coz).filter(uyar));
  if (!c) return 'yok'; if (macSay(S) && sor && !await sor(macSay(c.d))) return 'vazgecti'; if (!uyar(c)) return 'yok'; await koy({...c, kaynak: 'bulut'}, true); return 'dondu';      // soru beklerken satın alma gelmiş olabilir
}
export const depoDurum = () => ({acik, yazabilir, surum, yazilan, zincirde, buluta, kaynak, hatalar: hatalar.slice(-5), anahtar: Object.keys(S).length});
