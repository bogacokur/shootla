// node deneme/rekor.js [ekran klasörü] : sonuç kartındaki "rekora n puan kaldı" çubuğu ve oyun içinde rekorun geçildiği an (altı dil, dar ve yatay ekran)
const {ac}=require('./lib.js'),K=process.argv[2]||'';let kotu=0,say=0;const T=(m,ok,ek='')=>{say++;if(!ok)kotu++;console.log(ok?'tamam':'HATA ',m,ok?'':JSON.stringify(ek))};
const KUR=()=>{window.git=s=>{for(let i=0;i<s*60;i++)oyun.ilerlet(1/60)};window.at_=(n,k=1.07)=>{for(let j=0;j<n;j++){git(1.1);const o=oyun,g=o.saha.fizik.yercekimi,e=o.ben.elde,dx=o.pota.x-e.x,dy=o.pota.y-e.y,v=Math.sqrt(g*(dy+Math.hypot(dx,dy)))*k,A=g*dx*dx/(2*v*v),D=dx*dx-4*A*(A+dy),a=Math.atan((Math.abs(dx)+Math.sqrt(Math.max(0,D)))/(2*A));o.at(Math.sign(dx)*Math.cos(a)*v,Math.sin(a)*v);git(1)}return oyun.G.basket};
 window.bitir_=()=>{oyun.G.kalan=.01;let n=0;while(oyun.G.hal!='bitti'&&n++<1500){oyun.ilerlet(1/60);if(!oyun.G.duduk&&oyun.G.kalan>.2)oyun.G.kalan=.01}};
};
const kayit=(r,c=0)=>[r,c];
const kart=()=>{const e=document.querySelector('#sAz'),r=e.getBoundingClientRect(),p=document.querySelector('#son .panel'),q=p.getBoundingClientRect(),b=document.querySelector('#tekrar').getBoundingClientRect(),y=e.firstElementChild;return{ac:!e.hidden,yazi:y.textContent,en:parseFloat(e.querySelector('s').style.width),sr:getComputedStyle(document.querySelector('#sr')).display+'|'+document.querySelector('#sr').textContent,sigar:y.scrollWidth<=y.clientWidth+1&&r.left>=q.left&&r.right<=q.right&&q.top>=0&&q.bottom<=innerHeight+1&&b.bottom<=innerHeight,binen:!e.hidden&&['sp','sr','sy','tekrar','sonSira','sRank'].filter(i=>{const o=document.getElementById(i),z=o?.getBoundingClientRect();return z&&z.height&&!o.hidden&&r.left<z.right-1&&r.right>z.left+1&&r.top<z.bottom-1&&r.bottom>z.top+1})}};
const ac_=async(o)=>{const {once:[r,c],...e}=o,x=await ac('',{w:390,h:844,touch:true,...e});await x.p.waitForTimeout(500);await x.p.evaluate(KUR);await x.p.evaluate(([r,c])=>{oyun.K.rekor=r;oyun.K.cilgin=c;oyun.K.ogrendi=true;oyun.K.ders=['basket','sure','seri','odul','super','rakip'];oyun.K.toplam=60},[r,c]);x.d=(f,a)=>x.p.evaluate(f,a);return x};
(async()=>{
 const isler=[async()=>{ // kurallar
  const x=await ac_({once:kayit(40)}),d=x.d,yaz=n=>d(n=>{oyun.K.rekor=40;oyun.basla(false);at_(1);oyun.G.puan=n;bitir_();return oyun.G.puan},n);
  let p=await yaz(34),k=await d(kart);T('yaklaştı: çubuk var',k.ac&&k.yazi.includes(40-p)&&Math.abs(k.en-p/40*100)<1,[p,k]);
  p=await yaz(5);k=await d(kart);T('yarının altı: çubuk yok, rekor yazar',!k.ac&&/40/.test(k.sr),[p,k]);
  p=await yaz(40);k=await d(kart);T('eşit',k.ac?p==40&&k.en==100&&!/\d/.test(k.yazi):p>40,[p,k]);
  p=await yaz(60);k=await d(kart);T('yeni rekor: çubuk yok',!k.ac&&/!/.test(k.sr),[p,k]);
  await d(()=>oyun.basla(true));T('kart kapanınca iz yok',await d(()=>document.querySelector('#son').hidden));T('konsol temiz',!Object.keys(x.err).length,x.err);await x.kapat()},
 async()=>{ // an
  const x=await ac_({once:kayit(20,30)}),d=x.d;const an=()=>d(()=>{const L=[...document.querySelectorAll('.cizgiYazi canvas')];return L.filter(c=>c.getAnimations().some(a=>a.playState=='running')&&c.width>200).length});
  let r=await d(()=>{oyun.basla(false);at_(1);const a=oyun.G.rekorOldu;oyun.G.puan=19;at_(2);return[a,oyun.G.rekorOldu,oyun.G.puan]});T('rekor geçilince bir kez',!r[0]&&r[1]&&r[2]>20,r);if(K)await x.p.screenshot({path:K+'/an.png'});T('yazı ekranda',await an()>0);
  r=await d(()=>{oyun.basla(false);return oyun.G.rekorOldu});T('yeni oyunda sıfırlanır',r===false);
  r=await d(()=>{oyun.basla(true);oyun.G.puan=500;at_(2);return oyun.G.rekorOldu});T('serbest atışta yok',!r);
  await d(()=>oyun.evGit());r=await d(()=>{oyun.meydanBasla({tur:'meydan',tohum:7,kar:'yedi',saha:'sokak',rakip:null});oyun.G.puan=500;at_(2);return oyun.G.rekorOldu});T('meydanda yok',!r);
  await d(()=>oyun.evGit());r=await d(()=>{oyun.kipBasla('cilgin',false);at_(1);const a=[oyun.G.rekor0,oyun.G.rekorOldu];oyun.G.puan=30;at_(3);return[...a,oyun.G.rekorOldu,oyun.G.basket]});T('çılgın kendi rekoruyla',r[0]==30&&!r[1]&&(r[2]||r[3]<2),r);T('konsol temiz',!Object.keys(x.err).length,x.err);await x.kapat();
  const y=await ac_({once:kayit(0)});r=await y.d(()=>{oyun.basla(false);at_(3);bitir_();return[oyun.G.rekorOldu,oyun.G.basket]});T('ilk oyunda kutlama yok',!r[0]&&r[1]>0,r);await y.kapat()}];
 for(const [w,h] of [[320,568],[360,640],[390,844],[844,390],[667,375]])isler.push(async()=>{const x=await ac_({w,h,once:kayit(142)}),d=x.d;for(const l of ['tr','en','de','es','fr','pt']){await d(async l=>{(await import('./dil.js')).dilSec?.(l);oyun.basla(false);at_(1);oyun.G.puan=131;bitir_()},l);await x.p.waitForTimeout(150);const k=await d(kart);T(`${w}x${h} ${l}: ${k.yazi}`,k.ac&&k.sigar&&!k.binen.length,k);if(K)await x.p.screenshot({path:`${K}/kart-${w}x${h}-${l}.png`});await d(()=>{oyun.K.rekor=142;oyun.evGit()})}await x.kapat()});
 for(let i=0;i<isler.length;i+=3)await Promise.all(isler.slice(i,i+3).map(f=>f().catch(e=>{kotu++;console.log('HATA  yarıda',e.message.slice(0,300))})));
 console.log(`${say} deneme, ${kotu} hata`);process.exit(kotu?1:0)})();
