// parmak kalkınca topun elden çıkması kaç ms (oyun saati) sürüyor: her modda gerçek dokunuşla. node cikis.js
const {ac}=require('./lib.js');(async()=>{const {p,err,kapat}=await ac('',{w:390,h:844,touch:true});
await p.evaluate(()=>{oyun.gunluk.kapat();window.fire=(t,x,y)=>document.querySelector('canvas').dispatchEvent(new PointerEvent(t,{pointerId:7,clientX:x,clientY:y,bubbles:true,isPrimary:true,pointerType:'touch'}))});
for(const kip of ['ana','serbest']){await p.evaluate(k=>oyun.kipBasla(k),kip);await p.waitForTimeout(1200);console.log(kip,await p.evaluate(()=>{fire('pointerdown',200,400);fire('pointermove',150,520);const once=!!oyun.G.top;fire('pointerup',150,520);return {topVardi:once,hemenCikti:!oyun.G.top}}))}
await p.evaluate(()=>oyun.Mac.basla('dev'));const c=[];
for(let i=0;i<14&&c.length<6;i++){const r=await p.evaluate(async()=>{const M=oyun.Mac,s=()=>M.m.s,son=performance.now()+6000;while(!(s().hucum==0&&s().elde&&s().potaBos&&['oyun','gecis'].includes(s().faz)&&s().sure>60)){if(performance.now()>son)return null;await new Promise(requestAnimationFrame)}
 const sav=s().sav;fire('pointerdown',200,400);fire('pointermove',150,520);await new Promise(requestAnimationFrame);const t=s().t;fire('pointerup',150,520);while(s().elde&&performance.now()<son)await new Promise(requestAnimationFrame);return {sav,ms:Math.round((s().t-t)/.12)}});if(r)c.push(r)}
console.log('karsilasma',JSON.stringify(c),'hata',err.length);await kapat()})()
