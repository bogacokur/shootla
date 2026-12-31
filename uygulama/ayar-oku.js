/* ayar.json'u okur. --yayin verilirse (yalnız mağaza sürümü) gerçek AdMob kimlikleri (reklamYayin) deneme kimliklerinin yerine geçer.
   Bütün öteki derlemelerde Google'ın deneme reklamı kalır: kendi gerçek reklamına geliştirirken basmak AdMob hesabını kapattırır */
const fs = require('fs'), path = require('path');
module.exports = (yayin = process.argv.includes('--yayin')) => { const A = JSON.parse(fs.readFileSync(path.join(__dirname, 'ayar.json'), 'utf8')); if (yayin) for (const p in A.reklamYayin || {}) if (p != '_') A.reklam[p] = A.reklamYayin[p]; return A; };
