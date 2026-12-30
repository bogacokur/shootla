// node uygulama/magaza/resim-yap.js [diller=tr,en] [resimler=hepsi] [klasör] : App Store ekran görüntüleri, 1320x2868 (6,9 inç), oyunun kendisinden.
//   HAM=1: yalnız oyunun ekranı, küçük (sahne ayarlarken). Çıktı: ekran/<dil>/<sıra>-<ad>.png, ekran/<dil>-hepsi.jpg (toplu bakış)
//   Kilitli yayın sürümü (DENEME=false) sunulur, deneme düğmeleri görünmez. Sahneler SAHNE'de, başlıklar METIN'de.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),{alfasiz}=require('./png.js');
const KOK=path.join(__dirname,'../..'),HAM=!!process.env.HAM,DIL=(process.argv[2]||'tr,en').split(','),SEC=process.argv[3]&&process.argv[3]!='hepsi'?process.argv[3].split(','):null,O=process.argv[4]||path.join(__dirname,'ekran');
const W=1320,H=2868,gw=440,gh=956,MT={'.css':'text/css','.html':'text/html','.js':'text/javascript','.woff2':'font/woff2'};
const HEPSI=['yedi','kule','firtina','keskin','nine','robo','dino','zuzu','maske'],SAHA=['plaj','cati','ay','kapadokya','lunapark','kar'],ESYA=['top.sampiyon','top.karpuz','top.disko','top.yildizli','top.lav','kuyruk.gokkusagi','kuyruk.yildiz','kuyruk.kalp','file.neon','file.gokkusagi','file.iki','kutlama.konfeti','desen.simsek','desen.cizgili','desen.alev','desen.bant','renk.turkuaz','renk.turuncu','renk.fusya','renk.limon','renk.lavanta'];
/** başlık (iki satır) ve zemin rengi */
const METIN={
 sut:{renk:['#ff8a3c','#ff5a36'],tr:['Geri çek, bırak,','basket!'],en:['Pull back, let go,','swish!']},
 cilgin:{renk:['#9a4fd0','#5a2a92'],tr:['Her 3 baskette','kural değişir'],en:['New crazy rule','every 3 buckets']},
 blok:{renk:['#23a39b','#0f6d78'],tr:['Şutunu at,','rakibi blokla'],en:['Take your shot,','block theirs']},
 karakter:{renk:['#ff6f8f','#c93a6e'],tr:['9 karakter,','9 süper güç'],en:['9 characters,','9 super powers']},
 ucan:{renk:['#3d7be0','#2b3f9e'],tr:['Uçan pota, dev top,','üç top birden'],en:['Flying hoop, giant','ball, triple shot']},
 forma:{renk:['#ffb52c','#f07a1c'],tr:['Formanı ve topunu','kendin seç'],en:['Style your jersey','and your ball']},
 saha:{renk:['#e0643c','#8f2f5c'],tr:['Sokaktan Ay’a','7 farklı saha'],en:['7 courts, from the','street to the Moon']},
 meydan:{renk:['#35a56a','#17695a'],tr:['Arkadaşına','meydan oku'],en:['Challenge','your friends']},
};
const SIRA=Object.keys(METIN);
/* sayfada çalışan yardımcılar */
const YARDIM=()=>{const o=oyun;o.gunluk.kapat();o.G.sabit=true;window.git=s=>{for(let i=0;i<s*60;i++)o.ilerlet(1/60)};window.bak=(n=30,dt=1/30)=>{for(let i=0;i<n;i++)o.ciz(dt)};
 window.nis=(kk=1.08)=>{const f=o.saha.fizik,g=f.yercekimi,e=o.ben.elde,P=o.pota;let v,tx=P.x;for(let i=0;i<6;i++){const dx=tx-e.x,dy=P.y-e.y,V=Math.sqrt(g*(dy+Math.hypot(dx,dy)))*kk,A=g*dx*dx/(2*V*V),D=dx*dx-4*A*(A+dy),a=Math.atan((Math.abs(dx)+Math.sqrt(Math.max(0,D)))/(2*A));v=[Math.sign(dx)*Math.cos(a)*V,Math.sin(a)*V];const T=Math.abs(dx/v[0]);tx=P.x-f.ruzgar*T*T/2}return v};
 window.cekis=v=>{const hk=o.saha.kural.hizCarpan,s=Math.hypot(...v),l=(s/hk-4.5)/(o.stat.hizMax-4.5)*Math.min(Math.min(innerWidth,innerHeight*.8)*.64,300);o.G.cek={id:9,x:0,y:0,dx:-v[0]/s*l,dy:v[1]/s*l}};
 window.yer=(yon,hx,hy,bx,n=1)=>{let i=0;do o.yerles(false);while(o.pota.yon!=yon&&i++<80);const P=o.pota;P.hx=P.x=hx;P.hy=P.y=hy;P.mx=P.my=0;o.hedef.x=bx;git(n)};
 window.puan=(p,b,k,seri=0,guc=.6)=>{o.G.puan=p;o.G.basket=b;o.G.kalan=k;o.G.guc=guc;o.G.hal='oyun';o.A.seriTop?.(seri);document.getElementById('puan').textContent=p};
 window.kartsiz=()=>{document.getElementById('kipGiris').style.visibility='hidden'};
 window.temiz=()=>{for(const s of ['#ipucu','#bildiri','#el'])for(const e of document.querySelectorAll(s))e.style.visibility='hidden';document.querySelectorAll('.soz').forEach(e=>e.remove())}};
const SAHNE={
 sut:()=>{const o=oyun;o.sahaSec('sokak');o.karKur('yedi');o.K.kar='yedi';o.basla(false);yer(1,2.3,4.5,-2.1);puan(34,14,21.6,3,.8);cekis(nis());git(.5);bak();kartsiz()},
 cilgin:()=>{const o=oyun;o.sahaSec('lunapark');o.K.kar='zuzu';o.karKur('zuzu');o.kipBasla('cilgin');o.G.hal='oyun';o.C.no=3;o.C.zorla('devpota');o.yerles(false);git(3);yer(1,1.7,4.3,-2.3,2);puan(58,17,26,2,.5);cekis(nis());git(.4);bak()},
 blok:()=>{const o=oyun,m=()=>o.Mac.m,s=()=>m().s;o.sahaSec('plaj');o.K.kar='kule';o.karKur('kule');for(const r of ['dev','dev','dev','dev','dev','simsek','minare','usta','yayli']){o.Mac.basla(r);let n=0;while(n++<9000&&s().faz!='bitti'&&!(s().hucum==1&&s().faz=='oyun'&&s().o[1].kalkis>0&&s().o[1].kalkis<40&&Math.abs(s().o[1].x)<2.2))o.ilerlet(1/120);if(s().faz!='oyun'){o.Mac.cik();continue}m().girdi({t:s().t,player:0,type:'jump'});n=0;while(n++<200&&!s().top.some(t=>t.blok))o.ilerlet(1/120);if(s().top.some(t=>t.blok)){for(let i=0;i<4;i++){o.ilerlet(1/60);o.ciz(1/60)}return r}o.Mac.cik()}throw Error('blok bulunamadı')},
 karakter:()=>{const o=oyun;o.sahaSec('sokak');o.K.kar='dino';o.K.kip='cilgin';o.karKur('dino');o.evGit();let n=0;while(document.getElementById('kAd').textContent!=o.KARAKTERLER.dino.ad&&n++<12)o.karGez(1);git(1);bak(60)},
 ucan:()=>{const o=oyun;o.sahaSec('kar');o.K.kar='firtina';o.karKur('firtina');o.kipBasla('cilgin');o.G.hal='oyun';o.C.no=4;o.C.zorla('balon');o.yerles(false);git(3);yer(-1,-1.9,4.6,2.1,2);puan(81,23,18,3,1);const v=nis();o.G.cek=null;o.at(...v);git(.5);bak(4,1/60)},
 forma:()=>{const o=oyun;o.K.kar='keskin';o.karKur('keskin');o.evGit();o.form.soy.ac('renk');git(.5);bak(60)},
 saha:()=>{const o=oyun;o.sahaSec('kapadokya');o.K.kar='robo';o.karKur('robo');o.basla(false);yer(-1,-2.2,5.1,2.0);puan(47,18,16.8,2,1);const v=nis();o.G.cek=null;o.at(...v);git(.42);bak(4,1/60);kartsiz()},
 meydan:async()=>{const o=oyun,{kodla}=await import('./kod.js');o.sahaSec('cati');o.K.kar='maske';o.karKur('maske');o.evGit();bak(40);location.hash=kodla({tohum:77,kar:'nine',saha:'cati',cilgin:false,ad:'deniz',no:7,renk:[0xff7f9f,0xfff3dc,0x7a3f98],olay:[...Array(17)].map((_,i)=>[2+i*3,3]),sure:62,karsi:null});await new Promise(r=>setTimeout(r,400));document.getElementById('dKabul').click();puan(0,0,20,0,0);git(14);yer(-1,-2,4.7,2.1);puan(48,16,14.6,2,.7);cekis(nis());git(.5);bak();kartsiz()},
};
(async()=>{const s=http.createServer((r,o)=>{const f=path.join(KOK,decodeURI(r.url.split('?')[0]));fs.readFile(f,(e,d)=>{o.writeHead(e?404:200,{'content-type':MT[path.extname(f)]||'text/plain'});const a=path.basename(f);if(d&&a=='kayit.js')d=String(d).replace('DENEME = true','DENEME = false');if(d&&a=='oyun.js'){const y=String(d).replace('TAVAN = 1.75','TAVAN = 3');if(y==String(d))throw Error('TAVAN bulunamadı');d=y}o.end(d||'')})}).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),font=f=>fs.readFileSync(path.join(KOK,f)).toString('base64');
for(const dil of DIL){const K=path.join(O,HAM?'ham':dil);fs.mkdirSync(K,{recursive:true});
 const c=await b.newContext({viewport:{width:gw,height:gh},deviceScaleFactor:HAM?1:3,hasTouch:true,isMobile:true,locale:dil=='tr'?'tr-TR':'en-US'});
 await c.addInitScript(([H,S,E])=>{if(localStorage.getItem('sonsaniye'))return;const g=Math.floor(Date.now()/864e5);localStorage.setItem('sonsaniye-gunluk',JSON.stringify({v:1,kart:g,n:5,son:g,alinan:[g]}));localStorage.setItem('sonsaniye','86');localStorage.setItem('sonsaniye-ilerleme',JSON.stringify({yildiz:240,acik:H,sahalar:S,toplam:420,oyun:32,kar:'yedi',ogrendi:true,cilgin:104,tanit:['ana','mac','hafta','cilgin','serbest'],ders:['sut','basket','seri','yildiz','saat','ikiKat','super','savunma','carpan'],kartlar:['devpota','devtop','ay','firtina','balon','ikipota','uctop','zipzip','minik','gece']}));localStorage.setItem('sonsaniye-forma',JSON.stringify({v:1,elmas:65,sahip:E,takim:[{},{f:'turkuaz',f2:'turkuaz',s:'krem',a:'turuncu',d:'simsek',t:'karpuz',no:23},{}],sec:0}));localStorage.setItem('sonsaniye-karsilasma',JSON.stringify({v:1,mac:9,kazan:6}))},[HEPSI,SAHA,ESYA]);
 const q=await b.newPage({viewport:{width:W,height:H}});
 for(const ad of SEC||SIRA){const p=await c.newPage();p.on('pageerror',e=>console.log('HATA',ad,e.message));await p.goto(`http://localhost:${s.address().port}/index.html`);await p.waitForFunction('window.oyun?.gunluk',null,{timeout:60000});await p.waitForTimeout(700);
  await p.evaluate(()=>{window.requestAnimationFrame=()=>0});await p.waitForTimeout(60);await p.evaluate(YARDIM);if(ad=='forma')await p.evaluate(()=>oyun.form.soy&&import('./forma-kayit.js').then(m=>m.F.takimSec(1)));await p.evaluate(SAHNE[ad]);await p.waitForTimeout(1300);await p.evaluate(()=>{temiz();oyun.ciz(1/60)});await p.waitForTimeout(150);
  const g=await p.screenshot();await p.close();if(HAM){fs.writeFileSync(path.join(K,ad+'.png'),g);console.log(ad);continue}
  const [a,z]=METIN[ad].renk,m=METIN[ad][dil],i=SIRA.indexOf(ad)+1,gx=1112,sol=(W-gx)/2;
  await q.setContent(`<style>@font-face{font-family:T;src:url(data:font/woff2;base64,${font('titan.woff2')})}@font-face{font-family:T;src:url(data:font/woff2;base64,${font('titan-ext.woff2')});unicode-range:U+0100-0130,U+0132-0151,U+0154-02BA}body{margin:0;width:${W}px;height:${H}px;overflow:hidden;position:relative;background:linear-gradient(${a},${z})}
  svg{position:absolute;inset:0;opacity:.13}h1{position:absolute;left:0;right:0;top:112px;margin:0;text-align:center;font:400 118px/1.12 T;color:#fff3dc;white-space:nowrap;-webkit-text-stroke:22px #1b0f2b;paint-order:stroke fill;text-shadow:0 11px 0 #1b0f2b}h1 b{font-weight:400;color:#ffd23f}
  .t{position:absolute;left:${sol-16}px;top:478px;width:${gx}px;height:${Math.round(gx*gh/gw)}px;border:16px solid #1b0f2b;border-radius:104px;overflow:hidden;box-shadow:0 26px 0 #1b0f2b55}.t img{width:100%;height:100%;display:block}</style>
  <svg viewBox="0 0 1320 2868">${[...Array(12)].map((_,k)=>{const t=k*Math.PI/6,u=t+Math.PI/12;return`<path fill="#fff" d="M660 900L${660+3000*Math.cos(t)} ${900+3000*Math.sin(t)}L${660+3000*Math.cos(u)} ${900+3000*Math.sin(u)}z"/>`}).join('')}</svg><h1>${m[0]}<br><b>${m[1]}</b></h1><div class="t"><img src="data:image/png;base64,${g.toString('base64')}"></div>`);
  await q.evaluate(()=>document.fonts.ready);await q.waitForTimeout(250);const e=await q.evaluate(()=>{const r=document.createRange();r.selectNodeContents(document.querySelector('h1'));return r.getBoundingClientRect().width});if(e>W-70)console.log('HATA başlık geniş',dil,ad,e);
  fs.writeFileSync(path.join(K,`${i}-${ad}.png`),alfasiz(await q.screenshot()));console.log(dil,i,ad)}
 const L=fs.readdirSync(K).filter(f=>f.endsWith('.png')).sort();await q.setViewportSize({width:L.length*300,height:652});await q.setContent('<body style="margin:0;display:flex">'+L.map(f=>`<img width=300 src="data:image/png;base64,${fs.readFileSync(path.join(K,f)).toString('base64')}">`).join(''));await q.waitForTimeout(300);await q.screenshot({path:path.join(O,(HAM?'ham':dil)+'-hepsi.jpg'),type:'jpeg',quality:85});await c.close();await q.close()}
await b.close();s.close()})();
