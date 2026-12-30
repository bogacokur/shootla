// Sahte NativePurchases (@capgo/native-purchases 9.0.2, iOS Swift kaynağına göre). Sayfaya kopyalanıp çalışır: addInitScript(magazaKur, ayar)
//   Mağazanın kendisi (alınanlar, kapananlar) sayfa yenilense ve oyunun kaydı silinse de durur: localStorage'da 'sahte-magaza' (Apple'ın sunucusu gibi)
//   window.magaza: {plan, d, onayla(), iade(id), baska(urun)}   plan: 'tamam' iptal bekle hata unut asili eskisi (yeni ödeme yerine eski işlem döner); urunYok, kapatma (finish hata verir), ag (false: internet yok), gecmisVar (iOS 18 anahtarı)
//   Geri yüklemede eklenti hatayı telefonun dilinde verir (error.localizedDescription): iptal, İngilizce bir sözden tanınamaz
exports.magazaKur=(ayar={})=>{
  window.SahteYerel=window.SahteYerel||'ios';window.SahteEklenti=window.SahteEklenti||{};
  const oku=()=>JSON.parse(localStorage.getItem('sahte-magaza')||'{"no":2000000000000001,"islem":[],"bekleyen":[]}'),yaz=()=>localStorage.setItem('sahte-magaza',JSON.stringify(M.d)),dinle={},bek=ms=>new Promise(r=>setTimeout(r,ms));
  const FIYAT={'elmas.kucuk':'₺49,99','elmas.orta':'₺129,99','elmas.buyuk':'₺299,99',reklamsiz:'₺149,99'},M=window.magaza={plan:'tamam',urunYok:[],kapatma:true,gecmisVar:true,otomatik:false,cagri:[],...ayar,d:oku()};
  const cevap=i=>{const r={transactionId:i.id,productIdentifier:i.urun,purchaseDate:i.tarih,productType:'inapp',isUpgraded:false,ownershipType:'purchased',environment:'Sandbox',receipt:'x'};if(i.iade)r.revocationDate=i.iade;return r};
  const yeni=urun=>{const i={id:String(M.d.no++),urun,tarih:new Date().toISOString(),bitti:false};M.d.islem.push(i);yaz();return i},haber=(ad,v)=>{for(const f of dinle[ad]||[])f(v)},ag=()=>{if(M.ag===false)throw Error('The Internet connection appears to be offline.')};
  // eklenti load(): Transaction.updates açılışta kapanmamış işlemleri verir. Ayar kapalı değilse hemen KAPATIR ve dinleyen yoksa haber kaybolur
  const guncelle=async i=>{if(M.otomatik){i.bitti=true;yaz()}haber('transactionUpdated',{...cevap(i),willCancel:null,...(M.otomatik?{}:{needsFinish:true})})};
  setTimeout(()=>{for(const i of M.d.islem)if(!i.bitti)guncelle(i)},ayar.erken??60);
  M.onayla=()=>{const L=M.d.bekleyen;M.d.bekleyen=[];for(const u of L)guncelle(yeni(u));yaz()};M.iade=urun=>{for(const i of M.d.islem)if(i.urun==urun&&!i.iade){i.iade=new Date().toISOString();yaz();guncelle(i)}};M.baska=urun=>{const i=yeni(urun);i.bitti=true;yaz();return i};
  window.SahteEklenti.NativePurchases={
    async configure(o){if('autoFinishTransactions'in o)M.otomatik=o.autoFinishTransactions},addListener(ad,f){(dinle[ad]||=[]).push(f);return Promise.resolve({remove(){}})},
    async getProducts({productIdentifiers}){await bek(M.gecikme||20);ag();return{products:productIdentifiers.filter(u=>FIYAT[u]&&!M.urunYok.includes(u)).map(u=>({identifier:u,title:u,description:'',price:1,priceString:FIYAT[u],currencyCode:'TRY',currencySymbol:'₺',isFamilyShareable:false}))}},
    async purchaseProduct(o){M.cagri.push(o);await bek(M.gecikme||20);ag();if(M.urunYok.includes(o.productIdentifier))throw Error('Cannot find product for id '+o.productIdentifier);if(M.plan=='iptal')throw Error('User cancelled');if(M.plan=='bekle'){M.d.bekleyen.push(o.productIdentifier);yaz();throw Error('Transaction pending')}if(M.plan=='eskisi'){const e=M.d.islem.find(x=>x.urun==o.productIdentifier);return{...cevap(e),needsFinish:true}}if(M.plan=='hata')throw Error('Unable to Complete Request');if(M.plan=='asili')return new Promise(()=>{});
      // tüketilmeyen ürün ikinci kez alınmaz: aynı işlem döner
      let i=o.productIdentifier=='reklamsiz'&&M.d.islem.find(x=>x.urun=='reklamsiz'&&!x.iade)||yeni(o.productIdentifier);if(M.plan=='unut')return new Promise(()=>{});   // para çekildi, uygulama cevap alamadan öldü
      if(M.otomatik&&o.autoAcknowledgePurchases!==false){i.bitti=true;yaz();return cevap(i)}if(M.cift)haber('transactionUpdated',{...cevap(i),needsFinish:true});return{...cevap(i),needsFinish:true}},
    async getUnfinishedTransactions(){await bek(10);return{transactions:M.d.islem.filter(i=>!i.bitti).map(i=>({...cevap(i),needsFinish:true}))}},
    async finishTransaction({transactionId}){if(!/^\d+$/.test(transactionId))throw Error('Invalid transactionId format');if(!M.kapatma)throw Error('kapanmadi');const i=M.d.islem.find(x=>x.id==transactionId);if(!i)throw Error('Transaction not found or already finished. Transaction ID: '+transactionId);i.bitti=true;yaz()},
    async getPurchases({onlyCurrentEntitlements}={}){await bek(10);return{purchases:M.d.islem.filter(i=>i.urun=='reklamsiz'?!(onlyCurrentEntitlements&&i.iade):!onlyCurrentEntitlements&&(!i.bitti||M.gecmisVar)).map(cevap)}},
    async restorePurchases(){await bek(20);ag();if(M.plan=='iptal')throw Error('İstek iptal edildi')},async consumePurchase(){throw Error('consumePurchase is only available on Android')}};
};
