// node deneme/parmak.js : şut hassasiyeti ve savunmada kaydırma / dokunma ayrımı, gerçek dokunma olaylarıyla
const {ac}=require('./lib.js');(async()=>{let kotu=0;const T=(a,k,x='')=>{if(!k)kotu++;console.log(k?'tamam':'HATA ',a,x)};const {p,c,kapat}=await ac('',{w:390,h:844,touch:true,init:'localStorage.setItem("sonsaniye-karsilasma",JSON.stringify({v:1,mac:4}))'});const S=await c.newCDPSession(p),t=(type,x,y)=>S.send('Input.dispatchTouchEvent',{type,touchPoints:type=='touchEnd'?[]:[{x,y,id:1}]});
await p.evaluate(()=>{oyun.gunluk.kapat();oyun.K.ogrendi=true;oyun.basla(false);oyun.G.sabit=true});
const L=await p.evaluate(()=>[40,80,120,160,200,240].map(l=>{const v=oyun.hiz({dx:-l*.5,dy:l*.866}),e=oyun.ben.elde;return [l,+Math.hypot(v.x,v.y).toFixed(1),+(e.y+v.y*v.y/34).toFixed(1)].join('px ')}));console.log('çekiş, hız, tepe:',L.join(' | '),'görünen tavan',await p.evaluate(()=>+(oyun.D.boy-oyun.D.taban).toFixed(1)));
console.log(kotu+' hata');await kapat();process.exit(kotu?1:0)})()
