/* node uygulama/ios/resim-oku.js <çıktı dosyası> <klasör> : resim-yaz.sh'nin iş çıktısına yazdığı küçük ekran görüntülerini dosyaya çevirir */
const fs = require('fs'), [, , C, H] = process.argv; fs.mkdirSync(H, {recursive: true}); let ad = '', L = {};
for (const s of fs.readFileSync(C, 'utf8').split('\n')) { const m = /RESIM(\+?) (?:([\w.-]+) )?([A-Za-z0-9+/=]+)\s*$/.exec(s); if (!m) continue; if (!m[1]) { ad = m[2]; while (L[ad]) ad += '_'; L[ad] = ''; } L[ad] += m[3]; }
for (const a in L) { fs.writeFileSync(`${H}/${a}.jpg`, Buffer.from(L[a], 'base64')); console.log(a); }
