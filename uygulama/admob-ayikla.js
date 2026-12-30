/* node uygulama/admob-ayikla.js : AdMob eklentisinin kullanmadığımız "native ads" bölümünü ve onun çektiği hazır derlenmiş
   WebView Native UI Engine paketini iPhone tarafından çıkarır. npm ci'den sonra, cap sync'ten önce koşar (npm run esitle içinde).
   Neden: o paket iOS 26'da kendiliğinden özel bir Apple arayüzü (private API) kullanıyor; mağaza incelemesinde ret sebebidir.
   Eklentinin sürümü değişirse ya da beklenen satır bulunmazsa DURUR: yeni sürüm elle gözden geçirilir. İkinci kez koşunca bir şey yapmaz. */
const fs = require('fs'), path = require('path');
const SURUM = '9.1.2', D = path.join(__dirname, 'node_modules/@capacitor-community/admob'), K = path.join(D, 'ios/Sources/AdMobPlugin');
const dur = m => { console.error('ADMOB AYIKLAMA DURDU: ' + m); process.exit(1); }, yol = f => path.join(D, f), oku = f => fs.readFileSync(yol(f), 'utf8');
if (!fs.existsSync(D)) dur('önce: cd uygulama && npm ci');
const s = JSON.parse(oku('package.json')).version; if (s != SURUM) dur(`eklenti ${s}, bu betik ${SURUM} için yazıldı`);

/** Her parça dosyada tam bir kez geçmeli */
const DEGIS = {
  'Package.swift': [
    ['        .package(url: "https://github.com/webview-native-ui/engine.git", from: "1.2.3"),\n', ''],
    ['                .product(name: "WebViewNativeUIEngine", package: "engine"),\n', ''],
  ],
  'ios/Sources/AdMobPlugin/AdMobPlugin.swift': [
    ['import WebViewNativeUIEngine\n', ''],
    [/ {8}CAPPluginMethod\(name: "startNativeAdFeed"[\s\S]*?CAPPluginMethod\(name: "removeNativeAd", returnType: CAPPluginReturnPromise\),\n/, ''],
    ['    private let nativeAdExecutor = NativeAdExecutor()\n    private var nativeAdDocument: NativeUIDocumentObservation?\n', ''],
    [/ {4}deinit \{\n {8}let executor = nativeAdExecutor\n[\s\S]*?\n {4}\}\n\n/, ''],
    ['        nativeAdExecutor.plugin = self\n', ''],
    [/\n {4}\/\/ MARK: Native ads research preview\n[\s\S]*?(?=\n\}\n$)/, ''],
  ],
};
const temiz = () => !fs.existsSync(path.join(K, 'NativeAds')) && Object.keys(DEGIS).every(f => !/WebViewNativeUI|webview-native-ui|NativeAd|nativeAd/.test(oku(f)));
if (temiz()) { console.log('AdMob eklentisi zaten ayıklanmış'); process.exit(0); }
const yeni = {};
for (const [f, L] of Object.entries(DEGIS)) {
  let m = oku(f);
  for (const [a, b] of L) { const n = typeof a == 'string' ? m.split(a).length - 1 : (m.match(new RegExp(a.source, 'g')) || []).length; if (n != 1) dur(`${f}: "${String(a).slice(0, 70)}" ${n} kez bulundu, 1 olmalı (npm ci ile temiz kur)`); m = m.replace(a, () => b); }
  yeni[f] = m;
}
for (const f in yeni) fs.writeFileSync(yol(f), yeni[f]);
fs.rmSync(path.join(K, 'NativeAds'), {recursive: true, force: true});
fs.rmSync(yol('ios/Tests'), {recursive: true, force: true}); let p = oku('Package.swift');      // eklentinin kendi denemeleri de çıkan bölüme bakıyordu; uygulamaya hiç girmezler
const t = /,\n {8}\.testTarget\([\s\S]*?path: "ios\/Tests\/AdMobPluginTests"\)/; if (!t.test(p)) dur('Package.swift: deneme hedefi bulunamadı'); fs.writeFileSync(yol('Package.swift'), p.replace(t, ''));
if (!temiz()) dur('ayıklama eksik kaldı');
console.log('AdMob eklentisi ayıklandı: native ads ve WebView Native UI Engine yok');
