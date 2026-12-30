// node deneme/rank-benzet.mjs kalibre.json [günde oyun=12] : gerçek motorla, botun ham puanlarından çekerek oyuncu tiplerinin rank yolculuğu
import {dilHazir} from '../dil.js';await dilHazir;
import fs from 'fs';import * as R from '../rank.js';import {RANKLAR} from '../rank-veri.js';
const T=JSON.parse(fs.readFileSync(process.argv[2])),GUN=+process.argv[3]||12,B=['acemi','zayif','orta','iyi','usta'],K=Object.keys(T.sokak),S=Object.keys(T);
for(const s of S)for(const k of K)for(const b of B)T[s][k][b]=T[s][k][b].map(x=>x[0]).sort((a,b)=>a-b);
const q=(a,u)=>a[Math.min(a.length-1,u*a.length|0)],cek=(s,k,h)=>{const u=Math.random(),i=Math.min(3,h|0),f=h-i;return Math.round(Math.exp(Math.log(q(T[s][k][B[i]],u)+1)*(1-f)+Math.log(q(T[s][k][B[i+1]],u)+1)*f)-1)};
// h: ustalık 0 acemi .. 4 usta; n oyunda a'dan b'ye üstel öğrenme
const TIP={'hep acemi':()=>0,'hep zayif':()=>1,'hep orta':()=>2,'hep iyi':()=>3,'hep usta':()=>4,'gelisen (acemi>orta, 60 oyun)':n=>2-2*Math.exp(-n/60),'yetenekli (zayif>iyi, 120 oyun)':n=>3-2*Math.exp(-n/120),'ortalama (acemi>zayif+.5)':n=>1.5-1.5*Math.exp(-n/60)};
const karisik=process.argv[4]!='tek',GAMES=GUN*56,N=120,med=a=>{a=a.slice().sort((x,y)=>x-y);return a[a.length>>1]};
for(const [ad,f] of Object.entries(TIP)){const ilk=RANKLAR.map(()=>[]),son={28:[],56:[]},efs=[],kaz=[];
 for(let t=0;t<N;t++){let z=new Date(2026,0,1,12).getTime();R.rankKur({simdi:()=>z});const g=Array(7).fill(Infinity);g[0]=0;let w=0;
  for(let n=1;n<=GAMES;n++){z=new Date(2026,0,1,12).getTime()+Math.floor(n/GUN)*864e5;const k=karisik?K[Math.random()*6|0]:'yedi',s='sokak';R.oyunBasla({kar:k,saha:s,oran:.46});const p=cek(s,k,f(n)),r=R.oyunBitti({puan:p,basket:9,seri:3});if(r.kazandi)w++;const no=r.simdi.no;for(let j=1;j<=no;j++)if(g[j]==Infinity)g[j]=n;if(n==GUN*28)son[28].push(r.simdi.i)}
  son[56].push(R.durum().i);kaz.push(w/GAMES);g.forEach((v,i)=>ilk[i].push(v))}
 console.log(ad.padEnd(32),RANKLAR.slice(1).map((r,i)=>{const a=ilk[i+1],o=a.filter(v=>v<Infinity).length/N;return `${r.ad} ${o>.5?med(a):'-'}${o<.995?`(%${o*100|0})`:''}`}).join('  '),'| 28. gün',med(son[28]),'56. gün',med(son[56]),'kazanma %'+(med(kaz)*100|0))}
