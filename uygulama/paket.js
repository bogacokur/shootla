/* node uygulama/paket.js [--yayin] : telefon uygulamasının içine girecek oyunu uygulama/www klasörüne kurar.
     DENEME ve OLCUM kapanır, ayarlar ayar.json'dan yayin.js'e yazılır, Capacitor çekirdeği eklenir, açılış acilis.js'ten geçer (önce kayıt, sonra oyun).
     Uzak dosya, eksik dosya ya da değişmemiş bayrak bulursa durur. --yayin: ayrıca deneme reklam kimliği ve boş gizlilik/destek adresi kabul etmez */
const fs = require('fs'), path = require('path');
const KOK = path.join(__dirname, '..'), HEDEF = path.join(__dirname, 'www'), GECICI = HEDEF + '.yeni', YAYINDA = process.argv.includes('--yayin');
const A = JSON.parse(fs.readFileSync(path.join(__dirname, 'ayar.json'), 'utf8')), dur = m => { fs.rmSync(GECICI, {recursive: true, force: true}); console.error('PAKET DURDU: ' + m); process.exit(1); };
const oku = f => fs.readFileSync(path.join(KOK, f), 'utf8');

/* ---------- ayarlar ---------- */
const TEST = 'ca-app-pub-3940256099942544', denemeMi = p => Object.values(A.reklam[p]).some(k => k.startsWith(TEST)), test = denemeMi('ios');
for (const a of ['kimlik', 'ad', 'surum', 'yapi', 'meydan']) if (!A[a]) dur('ayar.json: ' + a + ' boş');
if (!/^\d+\.\d+\.\d+$/.test(A.surum) || !Number.isInteger(A.yapi)) dur('ayar.json: surum 1.0.0 biçiminde, yapi tam sayı olmalı');
for (const p of ['ios', 'android']) for (const [k, v] of Object.entries(A.reklam[p])) if (!(k == 'uygulama' ? /^ca-app-pub-\d{16}~\d{10}$/ : /^ca-app-pub-\d{16}\/\d{10}$/).test(v)) dur(`ayar.json: reklam.${p}.${k} biçimi yanlış`);
for (const a of ['meydan', 'gizlilik', 'destek']) if (A[a] && !/^https:\/\/\S+$/.test(A[a])) dur(`ayar.json: ${a} https:// ile başlamalı`);
const SAYAC = A.sayac || ''; if (SAYAC && !/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+(\/[\w-]+)*\/?$/.test(SAYAC)) dur('ayar.json: sayac yalnız https://ad.alan biçiminde bir adres olmalı');
if (YAYINDA) { if (test) dur('reklam kimlikleri hala Google\'ın deneme kimlikleri'); for (const a of ['gizlilik', 'destek']) if (!A[a]) dur(`ayar.json: ${a} adresi boş`); }
// her telefon türü kendi kimliğine bakar: Android'inki daha deneme kimliğiyken iPhone gerçek reklamla çıkabilir
const reklam = Object.fromEntries(['ios', 'android'].map(p => [p, {...A.reklam[p], yayin: !denemeMi(p)}]));
const YAYIN = {surum: A.surum, yapi: A.yapi, urun: A.urun, reklam, meydan: A.meydan, gizlilik: A.gizlilik, destek: A.destek, sayac: SAYAC};

/* ---------- değişen dosyalar ---------- */
const birKez = (f, m, a, b) => { const n = m.split(a).length - 1; if (n != 1) dur(`${f}: "${String(a).slice(0, 60)}" ${n} kez bulundu, 1 olmalı`); return m.replace(a, () => b); };
const DEGIS = {
  'kayit.js': m => birKez('kayit.js', m, 'export const DENEME = true;', 'export const DENEME = false;'),
  'olcum.js': m => { if (m.split('export const OLCUM = false;').length != 2) dur('olcum.js: OLCUM = false bulunamadı'); return m; },
  'meydan.js': m => birKez('meydan.js', m, /export const ADRES = '[^']*';/, `export const ADRES = '${A.meydan}';`),
  'yayin.js': () => `/* uygulama/paket.js yazdı (ayar.json), elle değiştirme */\nexport const YAYIN = ${JSON.stringify(YAYIN)};\n`,
  'index.html': m => {
    m = birKez('index.html', m, /<meta name="claude:search"[^>]*>\n?/, '');
    return birKez('index.html', m, '<script type="module" src="dil.js"></script>\n<script type="module" src="oyun.js"></script>', '<script src="capacitor.js"></script>\n<script type="module" src="acilis.js"></script>');
  },
};
fs.rmSync(GECICI, {recursive: true, force: true}); fs.mkdirSync(GECICI, {recursive: true}); let n = 0;
for (const f of fs.readdirSync(KOK)) {
  if (f.startsWith('.') || f.endsWith('.md') || !fs.statSync(path.join(KOK, f)).isFile()) continue;
  if (!/\.(js|css|html|woff2|webp|png|txt)$/.test(f)) dur('beklenmeyen dosya: ' + f);
  if (DEGIS[f]) fs.writeFileSync(path.join(GECICI, f), DEGIS[f](oku(f))); else fs.copyFileSync(path.join(KOK, f), path.join(GECICI, f)); n++;
}
for (const f in DEGIS) if (!fs.existsSync(path.join(GECICI, f))) dur(f + ' yok');
const cek = path.join(__dirname, 'node_modules/@capacitor/core/dist/capacitor.js'); if (!fs.existsSync(cek)) dur('önce: cd uygulama && npm ci');
fs.writeFileSync(path.join(GECICI, 'capacitor.js'), fs.readFileSync(cek, 'utf8').replace(/\n?\/\/# sourceMappingURL=.*\s*$/, '\n')); n++;

/* ---------- denetim ---------- */
// sayaç adresi yalnız yayin.js'te, aynen durabilir; başka dosyada ya da başka biçimde geçerse paket durur
const var_ = f => fs.existsSync(path.join(GECICI, f)), IZIN = [/^http:\/\/www\.w3\.org\/(1999\/xhtml|2000\/svg|1999\/xlink)/];
const ADRESLER = [A.meydan, A.gizlilik, A.destek].filter(Boolean);
for (const f of fs.readdirSync(GECICI)) {
  if (!/\.(js|css|html)$/.test(f)) continue; const m = fs.readFileSync(path.join(GECICI, f), 'utf8');
  if (/claude\.ai|claude:search/.test(m)) dur(f + ': claude adresi kalmış');
  // three.js'in ve Capacitor'ın kendi açıklamalarındaki adresler yüklenmez; oyunun dosyalarında ise hiç olmasın
  if (f != 'three.module.min.js' && f != 'capacitor.js') for (const [u] of m.matchAll(/(?:https?:)?\/\/(?=[a-z0-9-]+\.[a-z])[^\s'"`)<>]+/g)) if (!IZIN.some(r => r.test(u)) && !ADRESLER.some(a => u.startsWith(a)) && !(f == 'yayin.js' && u === SAYAC)) dur(`${f}: uzak adres ${u}`);
  const gerek = f.endsWith('.js') ? [...m.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.\/[^'"]+)['"]/g)].map(x => x[1]) : f.endsWith('.css') ? [...m.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)].map(x => x[1]).filter(x => !x.startsWith('data:') && !x.startsWith('#')) : [...m.matchAll(/(?:src|href)="([^"#]+)"/g)].map(x => x[1]);
  for (const g of gerek) if (/^[a-z]+:|^\/\//i.test(g) || !var_(g)) dur(`${f}: ${g} pakette yok`);
}
for (const l of ['tr', 'en', 'de', 'es', 'fr', 'pt']) if (!var_(`dil-${l}.js`)) dur('dil eksik: ' + l);
const say = (f, s) => fs.readFileSync(path.join(GECICI, f), 'utf8').includes(s);
if (!say('kayit.js', 'export const DENEME = false;') || say('kayit.js', 'DENEME = true;')) dur('DENEME kapanmadı'); if (!say('olcum.js', 'export const OLCUM = false;') || say('olcum.js', 'OLCUM = true;')) dur('OLCUM açık kaldı');
fs.rmSync(HEDEF, {recursive: true, force: true}); fs.renameSync(GECICI, HEDEF);
const boy = fs.readdirSync(HEDEF).reduce((a, f) => a + fs.statSync(path.join(HEDEF, f)).size, 0);
console.log(`www hazır: ${n} dosya, ${(boy / 1048576).toFixed(1)} MB, sürüm ${A.surum} (${A.yapi})${test ? ', reklam: GOOGLE DENEME KİMLİKLERİ' : ''}${A.gizlilik ? '' : ', gizlilik adresi boş'}`);
