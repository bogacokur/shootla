/* Capacitor ayarı. Kimlik ve ad tek yerden gelir: ayar.json.
   DİKKAT: ios.scheme ve server.hostname (capacitor://localhost) hiç değişmesin; değişirse sayfanın kendi deposu boş açılır (kalıcı depo yine kurtarır). */
const A = require('./ayar.json');
module.exports = {
  appId: A.kimlik, appName: A.ad, webDir: 'www', backgroundColor: '#2b2a6e', zoomEnabled: false,
  ios: {path: 'ios', contentInset: 'never', backgroundColor: '#2b2a6e', preferredContentMode: 'mobile', allowsLinkPreview: false},
  plugins: {
    SystemBars: {hidden: true, style: 'DARK'},
    NativePurchases: {autoFinishTransactions: false},      // ŞART: elmas kayda girmeden mağaza işlemi kapanmasın (satis.js)
  },
};
