// node deneme/kalibre.js [oyun sayısı=24] [genişlik yükseklik] [çıktı.json] : her karakter x beceri (sahalar yalnız görünüş, fizik aynı) için ham puanlar.
// Çıktı rank-veri.js çarpanlarını (kalibre-ozet.js) ve oyun sayısı benzetimini (rank-benzet.js) besler. Oyunun dengesi değişirse yeniden çalıştırın.
const {ac}=require('./lib.js'),{bot}=require('./bot.js'),fs=require('fs');const N=+process.argv[2]||24,W=+process.argv[3]||390,H=+process.argv[4]||844,CIK=process.argv[5]||'kalibre.json';
const L=(process.argv[6]||'yedi,kule,firtina,keskin,nine,robo,dino,zuzu,maske').split(','),S=['sokak'],B={acemi:{hata:.2,dus:1.5,ong:0,pay:0,av:0,zam:.1},zayif:null,orta:null,iyi:null,usta:{hata:.022,dus:.42,ong:1,pay:.25,av:.6,zam:1}},SIRA=['acemi','zayif','orta','iyi','usta'];
(async()=>{const T={},is=[];for(const s of S)for(const k of L)is.push([s,k]);const t0=Date.now();
await Promise.all([0,1,2,3].map(async()=>{const {p,kapat}=await ac('',{w:W,h:H});await p.evaluate(bot);await p.evaluate(B=>{for(const k in B)if(B[k])BEC[k]=B[k]},B);
while(is.length){const [s,k]=is.shift();for(const b of SIRA){const n=b=='iyi'||b=='usta'?Math.ceil(N/2):N;(T[s]||={});(T[s][k]||={})[b]=await p.evaluate(([s,k,b,n])=>{oyun.sahaKur(s);oyun.evGit();const a=[];for(let i=0;i<n;i++){const r=oynaOyun(k,b);a.push([r.puan,r.basket,r.seri,Math.round(r.sure)])}return a},[s,k,b,n])}}await kapat()}));
fs.writeFileSync(CIK,JSON.stringify(T));console.log('sn',(Date.now()-t0)/1000|0);
const o=a=>{const q=a.map(x=>x[0]).sort((x,y)=>x-y);return q[q.length>>1]};for(const s of S)for(const k of L)console.log(s.padEnd(6),k.padEnd(8),SIRA.map(b=>b+' '+o(T[s][k][b])).join('  '))})()
