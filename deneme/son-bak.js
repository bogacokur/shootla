// node deneme/son-bak.js <klasör> : ana sayfa (yeni karakter ve sahalar), kip sayfası, sırtta isim, yazarken ekran
const {ac}=require('./lib.js');const K=process.argv[2];(async()=>{const {p,err,kapat}=await ac('',{w:390,h:844,touch:true});const s=a=>p.screenshot({path:`${K}/${a}.png`});await p.evaluate(()=>{oyun.gunluk.kapat();oyun.K.ogrendi=true});
for(const [k,h] of [['dino','kapadokya'],['zuzu','lunapark'],['maske','kar']]){await p.evaluate(([k,h])=>{oyun.sahaSec(h);oyun.K.kar=k;oyun.karKur(k);oyun.evGit()},[k,h]);await p.waitForTimeout(1500);await s('ev-'+k)}
await p.evaluate(()=>document.getElementById('kip')?.click());await p.waitForTimeout(900);await s('kip');console.log(Object.keys(err));await kapat()})()
