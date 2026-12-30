// Sahte AdMob (@capacitor-community/admob 9.1.2, iOS Swift kaynağına göre). addInitScript(admobKur, ayar)
//   window.admob: {plan, ag, form, att, cagri, kapat(), odul()}   plan.odullu: 'elle' (admob.odul() ve admob.kapat() ile), 'tamam', 'yarida', 'acilmaz', 'asili' (hiç cevap yok), 'kapanmaz' (kapanış haberi hiç gelmez)
//   bolge: 'yok' (onay gerekmez) | 'avrupa' (form gerekir)     Reklam ekrandayken #sahteReklam sayfayı örter
exports.admobKur=(ayar={})=>{
  window.SahteYerel=window.SahteYerel||'ios';window.SahteEklenti=window.SahteEklenti||{};const {plan,...oteki}=ayar;
  const A=window.admob={ag:true,bolge:'yok',att:'notDetermined',attCevap:'authorized',onay:'',cagri:[],sure:30,...oteki,plan:{odullu:'tamam',gecis:'tamam',...plan}},dinle={},hazir={},bek=ms=>new Promise(r=>setTimeout(r,ms));let kuruldu=false,acik=null;
  const yaz=(ad,o)=>{A.cagri.push([ad,o])},haber=(ad,v={})=>{if(kuruldu)for(const f of dinle[ad]||[])f(v)},hata=(m,k)=>Object.assign(Error(m),{code:k}),ON={odullu:'onRewardedVideoAd',gecis:'interstitialAd'};
  const perde=v=>{let e=document.getElementById('sahteReklam');if(!v){e?.remove();return}e=document.createElement('div');e.id='sahteReklam';e.style.cssText='position:fixed;inset:0;z-index:99;background:#111;color:#fff;display:grid;place-items:center;font:20px sans-serif';e.textContent='SAHTE REKLAM '+v;document.body.append(e)};
  const hazirla=async(tur,o)=>{yaz('yukle-'+tur,o);await bek(A.cevapSure||20);if(!A.ag||A.dolu===false){haber(ON[tur]+'FailedToLoad',{code:A.ag?1:2,message:'No ad to show.'});throw hata(A.ag?'No ad to show.':'The Internet connection appears to be offline.',A.ag?'1':'2')}hazir[o.adId]=tur;haber(ON[tur]+'Loaded',{adUnitId:o.adId});return{adUnitId:o.adId}};
  const son=()=>{if(!acik)return;const a=acik;acik=null;perde('');if(a.tur=='gecis')delete hazir[a.id];/* eklenti kapanışta aynı kimlikli yeni reklamı da siler */if(a.tur=='odullu'&&!a.odul)a.red(hata('Rewarded ad dismissed before earning a reward.','REWARDED_AD_CANCELLED'));haber(ON[a.tur]+'Dismissed')};
  A.kapat=son;A.odul=()=>{if(acik?.tur=='odullu'&&!acik.odul){acik.odul=true;acik.coz({type:'Reward',amount:10});haber('onRewardedVideoAdReward',{type:'Reward',amount:10})}};A.acikMi=()=>acik?.tur||'';A.yok=()=>{acik=null;perde('')};
  const goster=(tur,id)=>new Promise(async(coz,red)=>{const p=A.plan[tur];yaz('goster-'+tur,id);if(p=='asili')return;if(acik)return red(hata('An ad is already showing'));if(!hazir[id])return red(hata("Ad wasn't ready"));delete hazir[id];
    if(p=='acilmaz'){if(tur=='gecis')coz({});await bek(5);if(tur=='odullu')red(hata('present failed','11'));haber(ON[tur]+'FailedToShow',{code:0,message:'x'});return}
    acik={tur,id,coz,red,odul:false};perde(tur);haber(ON[tur]+'Showed');if(tur=='gecis')coz({});if(p=='elle')return;await bek(A.sure);if(tur=='odullu'&&p!='yarida')A.odul();await bek(A.sure);if(p=='kapanmaz')return;son()});
  const durum=()=>{const g=A.bolge=='avrupa';return{status:!g?'NOT_REQUIRED':A.onay?'OBTAINED':'REQUIRED',canRequestAds:!g||!!A.onay,privacyOptionsRequirementStatus:g?'REQUIRED':'NOT_REQUIRED'}};
  window.SahteEklenti.AdMob={addListener(ad,f){(dinle[ad]||=[]).push(f);return Promise.resolve({remove(){}})},
    async initialize(o){yaz('initialize',o);await bek(10);kuruldu=true},async setApplicationMuted(o){yaz('sus',o)},
    async requestConsentInfo(){yaz('onayBak');await bek(15);if(!A.ag||A.umpHata)throw Error('Request consent info failed');return{...durum(),isConsentFormAvailable:A.bolge=='avrupa'}},
    async showConsentForm(){yaz('onayFormu');if(A.bolge!='avrupa')throw Error('Consent Form not available');await bek(A.formSure||30);A.onay='verildi';return durum()},async showPrivacyOptionsForm(){yaz('gizlilikFormu');await bek(20)},
    async trackingAuthorizationStatus(){return{status:A.att}},async requestTrackingAuthorization(){yaz('att');await bek(30);A.att=A.attCevap},
    prepareRewardVideoAd:o=>hazirla('odullu',o),prepareInterstitial:o=>hazirla('gecis',o),showRewardVideoAd:o=>goster('odullu',o?.adId),showInterstitial:o=>goster('gecis',o?.adId)};
};
