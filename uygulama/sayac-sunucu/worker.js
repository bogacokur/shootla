/* Shootla günlük sayaç sunucusu. Cloudflare Worker + D1; bu tek dosya panele olduğu gibi yapıştırılır (uygulama/SAYAC-REHBER.md).
   Gerekenler: D1 bağlantısı adı DB, gizli değişken adı SIFRE (en az 12 harf). Tablolar kendiliğinden kurulur.

   POST /    telefonun özeti (sayac.js). Yalnız toplamlara eklenir; istek, IP adresi, tarayıcı bilgisi okunmaz, saklanmaz, günlüğe yazılmaz
             204 yazıldı   400 geçersiz   413 büyük   503 yazılmadığı kesin (telefon ertesi gün yeniden dener)   500 belirsiz (telefon yeniden denemez)
   GET /     şifre sorar, sonra sayıları gösterir. Şifre adreste görünmez; 30 günlük imzalı çerez kalır, şifre değişince geçersiz olur

   TABLOLAR  gunler: oynanan gün x kaçıncı gün (kurulum günü = oynanan gün - kaçıncı gün; -1: kurulum günü bilinmiyor; kurulum günü, oyuncunun sayılmaya ilk evet dediği gündür) -> oyuncu, maç, teklif, izlenen, maç sayısı dilimleri
             surumler: oynanan gün x sürüm -> oyuncu        sinir: sunucu günü -> kabul edilen istek (kötüye kullanım sınırı) */
export const ENCOK = {boy: 1000, gun: 5, mac: 100, eski: 15, istek: 20000, dakika: 600, surum: 20, kacinci: 3650};
const ILK = '2026-12-01', GUN = 864e5, gunYaz = ms => new Date(ms).toISOString().slice(0, 10), ekle = (g, n) => gunYaz(Date.parse(g) + n * GUN);
const gunMu = g => typeof g == 'string' && /^\d{4}-\d\d-\d\d$/.test(g) && !isNaN(Date.parse(g)) && gunYaz(Date.parse(g)) == g, tam = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
const ayni = (o, L) => o && typeof o == 'object' && !Array.isArray(o) && Object.keys(o).sort().join() == L;
/** Bir günde kişi başına maç dilimleri: d1..d6 */
export const DILIM = [[1, 1], [2, 3], [4, 6], [7, 10], [11, 20], [21, ENCOK.mac]];

/** Geçerliyse [{oyun, no, mac, teklif, izlenen}], değilse null. Fazladan tek alan bile reddedilir */
export function dogrula(v, simdi = Date.now()) {
  if (!ayni(v, 'gunler,surum') || typeof v.surum != 'string' || !/^\d{1,2}\.\d{1,2}\.\d{1,2}$/.test(v.surum) || !Array.isArray(v.gunler) || !tam(v.gunler.length, 1, ENCOK.gun)) return null;
  const bugun = gunYaz(simdi), enEski = ekle(bugun, -ENCOK.eski), S = new Set(), L = [];
  for (const g of v.gunler) {
    if (!ayni(g, 'gun,izlenen,kurulum,mac,teklif') || !gunMu(g.kurulum) || !tam(g.gun, -1, ENCOK.kacinci) || !tam(g.mac, 1, ENCOK.mac) || !tam(g.teklif, 0, ENCOK.mac) || !tam(g.izlenen, 0, g.teklif)) return null;
    const oyun = g.gun < 0 ? g.kurulum : ekle(g.kurulum, g.gun); if (g.kurulum < ILK || oyun < enEski || oyun > bugun || S.has(oyun)) return null;      // biten gün hiçbir saat diliminde sunucunun gününden ileri olamaz
    S.add(oyun); L.push({oyun, no: g.gun, mac: g.mac, teklif: g.teklif, izlenen: g.izlenen});
  }
  return L;
}

/* ---------- veritabanı ---------- */
const D = DILIM.map((_, i) => 'd' + (i + 1)), hazir = new WeakSet();
async function kur(db) {
  if (hazir.has(db)) return;
  await db.batch([`CREATE TABLE IF NOT EXISTS gunler (oyun TEXT NOT NULL, no INTEGER NOT NULL, oyuncu INTEGER NOT NULL, mac INTEGER NOT NULL, teklif INTEGER NOT NULL, izlenen INTEGER NOT NULL, ${D.map(d => d + ' INTEGER NOT NULL').join(', ')}, PRIMARY KEY (oyun, no)) WITHOUT ROWID`,
    'CREATE TABLE IF NOT EXISTS surumler (oyun TEXT NOT NULL, surum TEXT NOT NULL, oyuncu INTEGER NOT NULL, PRIMARY KEY (oyun, surum)) WITHOUT ROWID', 'CREATE TABLE IF NOT EXISTS sinir (gun TEXT PRIMARY KEY, n INTEGER NOT NULL) WITHOUT ROWID'].map(s => db.prepare(s)));
  hazir.add(db);
}
const ALAN = ['oyuncu', 'mac', 'teklif', 'izlenen', ...D], EKLE = `INSERT INTO gunler (oyun, no, ${ALAN.join(', ')}) VALUES (${ALAN.concat(0, 0).map(() => '?').join(', ')}) ON CONFLICT (oyun, no) DO UPDATE SET ${ALAN.map(a => `${a} = ${a} + excluded.${a}`).join(', ')}`;
// uydurma sürümlerle tablo şişirilemesin: bir günde en çok ENCOK.surum ayrı sürüm
const SURUM = `INSERT INTO surumler (oyun, surum, oyuncu) SELECT ?1, ?2, 1 WHERE (SELECT COUNT(*) FROM surumler WHERE oyun = ?1) < ${ENCOK.surum} OR EXISTS (SELECT 1 FROM surumler WHERE oyun = ?1 AND surum = ?2) ON CONFLICT (oyun, surum) DO UPDATE SET oyuncu = oyuncu + 1`;

/* ---------- telefondan gelen ---------- */
let dk = 0, dkN = 0;
const cevap = (durum, ek = {}) => new Response(null, {status: durum, headers: {'access-control-allow-origin': '*', 'cache-control': 'no-store', ...ek}});
async function govdeOku(istek) {
  if (+istek.headers.get('content-length') > ENCOK.boy) return null; const r = istek.body?.getReader(); if (!r) return ''; const P = []; let n = 0;
  for (;;) { const {done, value} = await r.read(); if (done) break; n += value.length; if (n > ENCOK.boy) { r.cancel().catch(() => {}); return null; } P.push(value); }
  const t = new Uint8Array(n); let i = 0; for (const p of P) { t.set(p, i); i += p.length; } return new TextDecoder().decode(t);
}
async function al(istek, env) {
  if (!['capacitor://localhost', 'https://localhost'].includes(istek.headers.get('origin'))) return cevap(403);      // başka sitelerden gelen rastgele istekler. Kesin koruma değildir
  const m = await govdeOku(istek); if (m === null) return cevap(413); let v = null; try { v = JSON.parse(m); } catch {} const L = dogrula(v); if (!L) return cevap(400);
  const simdi = Date.now(), d = Math.floor(simdi / 6e4); if (d != dk) { dk = d; dkN = 0; } if (++dkN > ENCOK.dakika || !env.DB) return cevap(503);
  // buraya kadar ve sınır satırında hata: toplamlara dokunulmadı
  try { await kur(env.DB); const s = await env.DB.prepare(`INSERT INTO sinir (gun, n) VALUES (?, 1) ON CONFLICT (gun) DO UPDATE SET n = n + 1 WHERE n < ${ENCOK.istek} RETURNING n`).bind(gunYaz(simdi)).first(); if (!s) return cevap(503); } catch { return cevap(503); }
  // batch tek işlemdir: ya hepsi yazılır ya hiçbiri. Hata gelirse hangisi olduğu bilinmez, bu yüzden 503 değil 500
  try { await env.DB.batch(L.flatMap(g => [env.DB.prepare(EKLE).bind(g.oyun, g.no, 1, g.mac, g.teklif, g.izlenen, ...DILIM.map(([a, b]) => +(g.mac >= a && g.mac <= b))), env.DB.prepare(SURUM).bind(g.oyun, v.surum)])); return cevap(204); } catch { return cevap(500); }
}

/* ---------- şifre ---------- */
const U = s => new TextEncoder().encode(s), CEREZ = '__Host-sayac', OMUR = 30 * 86400;
/** Süre, kaç harfin tuttuğunu ele vermez: iki özetin bütün baytları karşılaştırılır */
export async function esit(a, b) { const [x, y] = (await Promise.all([a, b].map(s => crypto.subtle.digest('SHA-256', U(s))))).map(h => new Uint8Array(h)); let f = 0; for (let i = 0; i < x.length; i++) f |= x[i] ^ y[i]; return f === 0; }
async function imza(sifre, son) { const k = await crypto.subtle.importKey('raw', U(sifre), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']); return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, U('sayac|' + son)))].map(b => b.toString(16).padStart(2, '0')).join(''); }
async function girdiMi(istek, sifre) { const c = new RegExp(CEREZ + '=(\\d{1,12})\\.([0-9a-f]{64})').exec(istek.headers.get('cookie') || ''); return !!c && +c[1] > Date.now() / 1000 && await esit(c[2], await imza(sifre, c[1])); }

/* ---------- okuma ---------- */
const topl = (L, a) => L.reduce((t, r) => t + r[a], 0);
async function sayilar(db, bugun) {
  await kur(db); const {results: R} = await db.prepare('SELECT * FROM gunler WHERE oyun >= ?').bind(ekle(bugun, -30)).all(), {results: S} = await db.prepare('SELECT surum, SUM(oyuncu) AS oyuncu FROM surumler WHERE oyun >= ? GROUP BY surum ORDER BY oyuncu DESC LIMIT 5').bind(ekle(bugun, -7)).all();
  const gunler = Array.from({length: 30}, (_, i) => { const g = ekle(bugun, -i - 1), L = R.filter(r => r.oyun == g); return {g, oyuncu: topl(L, 'oyuncu'), yeni: topl(L.filter(r => !r.no), 'oyuncu'), mac: topl(L, 'mac')}; }), L = R.filter(r => r.oyun >= gunler[29].g && r.oyun < bugun);
  return {gunler, oyuncu: topl(L, 'oyuncu'), mac: topl(L, 'mac'), teklif: topl(L, 'teklif'), izlenen: topl(L, 'izlenen'), dilim: D.map(d => topl(L, d)), surum: S};
}
const oran = (a, b) => b ? '%' + Math.round(100 * a / b) : '-', kes = n => (Math.round(n * 10) / 10).toString().replace('.', ','), binlik = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
const kac = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), tarih = g => new Date(g + 'T12:00:00Z').toLocaleDateString('tr-TR', {day: 'numeric', month: 'short', weekday: 'short', timeZone: 'UTC'});
const CSS = 'body{margin:0;background:#fff3dc;color:#1b0f2b;font:17px/1.45 system-ui,sans-serif}main{max-width:620px;margin:0 auto;padding:18px 16px 50px}h1{font-size:25px;margin:6px 0}h2{font-size:19px;margin:28px 0 8px;color:#7a3f98}.k{display:grid;grid-template-columns:1fr 1fr;gap:10px}.k div{background:#fff;border:2px solid #1b0f2b;border-radius:14px;padding:11px 12px}.k b{display:block;font-size:30px;line-height:1.15}small,.n{font-size:14.5px;color:#5b4a6b}table{width:100%;border-collapse:collapse}td,th{text-align:right;padding:7px 5px;border-bottom:1px solid #1b0f2b33;font-weight:400}td:first-child,th:first-child{text-align:left;white-space:nowrap}th{font-size:14.5px;color:#5b4a6b}.c{width:45%}.c i{display:block;height:15px;border-radius:0 4px 4px 0;background:#7a3f98}input,button{font:inherit;width:100%;box-sizing:border-box;padding:13px;border:2px solid #1b0f2b;border-radius:12px;margin:6px 0}button{background:#ffc44d;font-weight:700}';
const sayfa = (ic, durum = 200, ek = {}) => new Response(`<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Shootla sayaç</title><style>${CSS}</style></head><body><main><h1>Shootla sayaç</h1>${ic}</main></body></html>`,
  {status: durum, headers: {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'same-origin', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'", ...ek}});
const giris = (not = '') => `<p>${not || 'Sayıları görmek için şifreni yaz.'}</p><form method="post" action="/giris"><input type="password" name="sifre" autocomplete="current-password" aria-label="Şifre" maxlength="200" required autofocus><button>Aç</button></form>`;
function goster(s) {
  const kutu = (b, ad, alt) => `<div><b>${b}</b>${ad}<br><small>${alt}</small></div>`, enCok = Math.max(1, ...s.dilim);
  return `<p class="n">Son 30 gün. Yalnız sayılmaya evet diyen oyuncular vardır; ilk gün, evet dedikleri gündür. Bir günün sayısı, oyuncu oyunu sonraki bir gün açınca gelir; son birkaç gün hep eksik görünür.</p>
<div class="k">${kutu(s.oyuncu ? kes(s.mac / s.oyuncu) : '-', 'Kişi başına maç', 'oynadığı bir günde')}${kutu(oran(s.izlenen, s.teklif), '10 saniye reklamı izleme', `${binlik(s.teklif)} teklifte ${binlik(s.izlenen)}`)}</div>
<p class="n"><b>Dikkat:</b> her oyuncunun oynadığı son gün buraya hiç ulaşmaz. Bu yüzden oyuncu ve yeni oyuncu sayıları gerçekte daha yüksektir. Ertesi gün ve 7. gün dönüş oranı aynı nedenle yanlış çıkar, gerçekten yüksek de düşük de olabilir; o yüzden gösterilmiyor.</p>
<h2>Bir günde kaç maç?</h2><table>${DILIM.map(([a, b], i) => `<tr><td>${a == b ? a : i == 5 ? a + ' ve üstü' : a + '-' + b} maç</td><td class="c"><i style="width:${Math.round(100 * s.dilim[i] / enCok)}%"></i></td><td>${oran(s.dilim[i], s.oyuncu)}</td></tr>`).join('')}</table>
<h2>Gün gün</h2><table><tr><th>Gün</th><th>Oyuncu</th><th>Yeni</th><th>Kişi başına maç</th></tr>${s.gunler.map(g => `<tr><td>${tarih(g.g)}</td><td>${binlik(g.oyuncu)}</td><td>${binlik(g.yeni)}</td><td>${g.oyuncu ? kes(g.mac / g.oyuncu) : '-'}</td></tr>`).join('')}</table>
${s.surum.length ? `<h2>Sürümler, son 7 gün</h2><p>${s.surum.map(x => `${kac(x.surum)}: ${oran(x.oyuncu, topl(s.surum, 'oyuncu'))}`).join(', ')}</p>` : ''}`;
}
async function oku(istek, env, yol) {
  const sifre = String(env.SIFRE || ''); if (sifre.length < 12) return sayfa('<p>Kurulum bitmedi: <b>SIFRE</b> adlı gizli değişken yok ya da 12 harften kısa.</p>', 500); if (!env.DB) return sayfa('<p>Kurulum bitmedi: <b>DB</b> adlı veritabanı bağlantısı yok.</p>', 500);
  if (yol == '/giris' && istek.method == 'POST') {
    const m = await govdeOku(istek); if (m === null || !await esit(new URLSearchParams(m).get('sifre') || '', sifre)) { await new Promise(r => setTimeout(r, 600)); return sayfa(giris('Şifre yanlış. Bir daha dene.'), 401); }
    const son = Math.floor(Date.now() / 1000) + OMUR; return new Response(null, {status: 303, headers: {location: '/', 'cache-control': 'no-store', 'set-cookie': `${CEREZ}=${son}.${await imza(sifre, String(son))}; Path=/; Max-Age=${OMUR}; HttpOnly; Secure; SameSite=Strict`}});
  }
  if (!await girdiMi(istek, sifre)) return sayfa(giris()); return sayfa(goster(await sayilar(env.DB, gunYaz(Date.now()))));
}
export default {
  async fetch(istek, env) {
    const yol = new URL(istek.url).pathname;
    try {
      if (istek.method == 'OPTIONS') return cevap(204, {'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400'});
      if (yol == '/' && istek.method == 'POST') return await al(istek, env); if (yol == '/' && istek.method == 'GET' || yol == '/giris' && istek.method == 'POST') return await oku(istek, env, yol); return cevap(404);
    } catch { return istek.method == 'POST' && yol == '/' ? cevap(500) : sayfa('<p>Sayılar şu an okunamadı. Biraz sonra yeniden dene.</p>', 500); }
  },
};
