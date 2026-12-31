/* node uygulama/ios-ayar.js            ayar.json'daki kimlik, ad, sürüm, reklam kimliği, SKAdNetwork listesi ve simgeyi Xcode projesine yazar
   node uygulama/ios-ayar.js --denetle  cap sync'ten sonra: projede eksik ya da tutarsız bir şey varsa durur (--yayin: deneme kimliği ve eksik simge de durdurur) */
const fs = require('fs'), path = require('path'), plist = require('plist');
const APP = path.join(__dirname, 'ios/App'), A = require('./ayar-oku.js')(), SKA = JSON.parse(fs.readFileSync(path.join(__dirname, 'skadnetwork.json'), 'utf8')).liste;
const PBX = path.join(APP, 'App.xcodeproj/project.pbxproj'), INFO = path.join(APP, 'App/Info.plist'), SIMGE = path.join(APP, 'App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'), KAYNAK = path.join(__dirname, 'magaza/simge-1024.png');
const hata = [], uyari = [], YAYINDA = process.argv.includes('--yayin'), oku = f => fs.readFileSync(f, 'utf8');
/** Mağaza simgesi: 1024x1024, saydamlık yok */
function simgeBak(f) { const b = fs.readFileSync(f); if (b.toString('latin1', 1, 4) != 'PNG') return 'PNG değil'; const [w, h, tur] = [b.readUInt32BE(16), b.readUInt32BE(20), b[25]]; return w != 1024 || h != 1024 ? `${w}x${h}, 1024x1024 olmalı` : tur == 4 || tur == 6 || b.includes('tRNS') ? 'saydam olamaz' : ''; }

if (!process.argv.includes('--denetle')) {
  const yaz = (m, r, y, n) => { const L = m.match(r) || []; if (L.length != n) { console.error(`project.pbxproj: ${r} ${L.length} kez, ${n} olmalı`); process.exit(1); } return m.replace(r, y); };
  let p = oku(PBX);
  p = yaz(p, /PRODUCT_BUNDLE_IDENTIFIER = (?![^;]*\.(?:uitests|ictest);)[^;]+;/g, `PRODUCT_BUNDLE_IDENTIFIER = ${A.kimlik};`, 2); p = yaz(p, /PRODUCT_BUNDLE_IDENTIFIER = [^;]*\.uitests;/g, `PRODUCT_BUNDLE_IDENTIFIER = ${A.kimlik}.uitests;`, 2); p = yaz(p, /PRODUCT_BUNDLE_IDENTIFIER = [^;]*\.ictest;/g, `PRODUCT_BUNDLE_IDENTIFIER = ${A.kimlik}.ictest;`, 2);
  p = yaz(p, /MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${A.surum};`, 6); p = yaz(p, /CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${A.yapi};`, 6); fs.writeFileSync(PBX, p);
  const i = plist.parse(oku(INFO)); i.CFBundleDisplayName = A.ad; i.GADApplicationIdentifier = A.reklam.ios.uygulama; i.SKAdNetworkItems = SKA.map(k => ({SKAdNetworkIdentifier: k})); fs.writeFileSync(INFO, plist.build(i, {indent: '\t'}) + '\n');
  if (fs.existsSync(KAYNAK)) { const h = simgeBak(KAYNAK); if (h) hata.push('magaza/simge-1024.png: ' + h); else fs.copyFileSync(KAYNAK, SIMGE); } else uyari.push('magaza/simge-1024.png yok, Capacitor\'ın hazır simgesi duruyor');
} else {
  const p = oku(PBX), i = plist.parse(oku(INFO)), bak = (k, m) => { if (!k) hata.push(m); }, G = path.join(APP, 'App/public'), var_ = f => fs.existsSync(f);
  bak(p.includes(`PRODUCT_BUNDLE_IDENTIFIER = ${A.kimlik};`) && p.includes(`MARKETING_VERSION = ${A.surum};`) && p.includes(`CURRENT_PROJECT_VERSION = ${A.yapi};`), 'kimlik ya da sürüm ayar.json ile aynı değil'); bak(!p.includes('TARGETED_DEVICE_FAMILY = "1,2"'), 'iPad açık kalmış');
  bak(i.GADApplicationIdentifier == A.reklam.ios.uygulama, 'Info.plist reklam kimliği farklı'); bak(i.SKAdNetworkItems?.length == SKA.length, 'SKAdNetwork listesi eksik'); bak(/Google/.test(i.NSUserTrackingUsageDescription), 'izleme izni açıklaması yok ya da Google\'ın reklam kimliğini kullandığını söylemiyor'); bak(i.ITSAppUsesNonExemptEncryption === false, 'şifreleme beyanı yok'); bak(i.SKIncludeConsumableInAppPurchaseHistory === true, 'satın alma geçmişi anahtarı yok');
  for (const l of ['en', 'tr', 'de', 'es', 'fr', 'pt']) { const f = path.join(APP, `App/${l}.lproj/InfoPlist.strings`); bak(var_(f) && /"NSUserTrackingUsageDescription" = "[^"]*Google[^"]*";/.test(oku(f)), l + ' InfoPlist.strings yok ya da izleme izni açıklaması eksik'); }
  bak(var_(path.join(G, 'index.html')) && oku(path.join(G, 'index.html')).includes('acilis.js'), 'oyun projeye kopyalanmamış: cap sync'); bak(var_(path.join(G, 'kayit.js')) && oku(path.join(G, 'kayit.js')).includes('DENEME = false'), 'projedeki oyun deneme sürümü');
  const c = path.join(APP, 'App/capacitor.config.json'); if (var_(c)) { const k = JSON.parse(oku(c)); bak(!k.server?.url, 'capacitor uzak adrese bağlı'); bak(k.plugins?.NativePurchases?.autoFinishTransactions === false, 'satın alma işlemleri kayıttan önce kapanabilir (autoFinishTransactions)'); for (const e of ['AdMobPlugin', 'AppPlugin', 'HapticsPlugin', 'PreferencesPlugin', 'SharePlugin', 'NativePurchasesPlugin']) bak(k.packageClassList?.includes(e), e + ' kayıtlı değil'); } else hata.push('capacitor.config.json yok: cap sync');
  const AD = path.join(__dirname, 'node_modules/@capacitor-community/admob'), KILIT = path.join(APP, 'App.xcodeproj/project.xcworkspace/xcshareddata/swiftpm/Package.resolved');
  bak(!/webview-native-ui/.test(oku(path.join(AD, 'Package.swift'))) && !var_(path.join(AD, 'ios/Sources/AdMobPlugin/NativeAds')), 'AdMob eklentisi ayıklanmamış: node admob-ayikla.js'); bak(!oku(KILIT).includes('webview-native-ui'), 'Package.resolved içinde WebView Native UI Engine var');
  if (YAYINDA) { bak(!A.reklam.ios.uygulama.startsWith('ca-app-pub-3940256099942544'), 'reklam kimliği hala Google\'ın deneme kimliği'); bak(var_(KAYNAK) && !simgeBak(KAYNAK) && fs.readFileSync(KAYNAK).equals(fs.readFileSync(SIMGE)), 'simge yerine konmamış'); }
}
for (const u of uyari) console.log('uyarı: ' + u); if (hata.length) { console.error('IOS DURDU:\n  ' + hata.join('\n  ')); process.exit(1); } console.log(process.argv.includes('--denetle') ? 'iOS projesi tamam' : `iOS projesi güncellendi: ${A.kimlik} ${A.surum} (${A.yapi})`);
