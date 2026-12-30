// Aynı tohum: 30/60/120 kare, farklı nişancı, farklı atış sayısı -> aynı yerleşimler. Ayrıca kod gidiş dönüşü ve hayalet eşleşmesi.
const {ac}=require('./lib.js'),{bot}=require('./bot.js');
(async()=>{const {p,kapat,err}=await ac('',{w:390,h:844,touch:true});await p.evaluate(bot);
console.log(await p.evaluate(async()=>{const o=oyun,{G,Z}=o,cikti=[];const K=await import('./kod.js');
 const iz=()=>({n:G.basket,x:o.pota.hx,y:o.pota.hy,mx:o.pota.mx,my:o.pota.my,hz:o.pota.hz,yon:o.pota.yon,h:o.hedef.x,t0:o.pota.t,s:o.sav.map(d=>[d.acik,d.acik?d.hedef:0,+((d.s-o.pota.t+4200*d.st.per)%d.st.per).toFixed(5)%+d.st.per.toFixed(5)]),od:G.odul&&[G.odul.tur,G.odul.g.position.x,G.odul.g.position.y]});
 const oyna=(m,dtler,bec)=>{o.meydanBasla(m);const l={},yol={};let kol=0,kol2=0,at=0,s=0,i=0,sonB=-1,n=0;const b={...BEC[bec]};l[0]=iz();
  while(G.hal!='bitti'&&n++<90000){const dt=dtler[i++%dtler.length];o.ilerlet(dt);if(G.basket!=sonB){sonB=G.basket;l[sonB]=null}
   if(!l[G.basket]&&G.yerT<=0){l[G.basket]=iz();l[G.basket].t0-=dt}
   if(l[G.basket]&&!kol){const q=o.pota.t-l[G.basket].t0;(yol[G.basket]||=[]).push([q,o.pota.x,o.pota.y,o.sav[0].acik?o.sav[0].x:0,o.sav[0].acik?o.sav[0].y:0])}
   if(G.sup=='uzunkol')kol=1;if(!G.sup&&kol&&G.basket!=kol2){kol=0}kol2=G.basket;if(G.guc>=1&&!G.sup)o.superBas();const uc=o.toplar.some(t=>t.canli&&!t.elde&&!t.olu&&!t.sayi);if(uc||G.yerT>0){s=0;continue}s+=dt;if(G.top&&G.top.b>.9&&s>b.dus){const v=nisanla(b);o.at(...v);at++;s=0}}
  return{l,yol,at,puan:G.puan,basket:G.basket,sure:Z.gecen,olay:Z.olay.slice(),uygun:Z.uygun}};
 const F={30:[1/30],60:[1/60],120:[1/120],karisik:[1/30,1/120,1/60,.05,1/90]};
 for(const [kar,saha] of [['yedi','sokak'],['firtina','plaj'],['kule','cati'],['robo','ay']]){const m={tur:'meydan',tohum:123456789,kar,saha};
  const r=[];for(const [ad,f] of Object.entries(F))for(const b of ['iyi','orta'])for(let i=0;i<2;i++)r.push([ad+b,oyna(m,f,b)]);
  let yild=0,fark=0,kars=0,enN=0;for(const [,a] of r)for(const [n,y] of Object.entries(a.l)){if(!y)continue;for(const [,c] of r){const z=c.l[n];if(!z||c===a)continue;kars++;enN=Math.max(enN,+n);const tav=(y.od?.[0]||z.od?.[0])=='yildiz'&&!(y.od&&z.od);if(tav)yild++;const A=JSON.stringify({...y,t0:0,...(tav&&{od:0})}),B=JSON.stringify({...z,t0:0,...(tav&&{od:0})});if(A!=B||Math.abs(y.t0-z.t0)>.03){if(!fark++)cikti.push(A+'\n'+B+' '+y.t0+' '+z.t0)}}}
  // pota yolu: ayni yerlesimin ayni saniyesinde 30 ile 120 kare arasi en cok fark (ilk 1 sn: onceki yerden gelis)
  let dx=0,dy=0,dsx=0,dsy=0;const a=r.filter(x=>x[0].startsWith('30')),c=r.filter(x=>x[0].startsWith('120'));for(const [,p1] of a)for(const [,p2] of c)for(const n in p1.yol){const u=p1.yol[n],w=p2.yol[n];if(!w)continue;for(const e of u){if(e[0]<1.6||p1.gec)continue;let lo=0;while(lo<w.length-1&&w[lo][0]<e[0])lo++;if(!lo||w[lo][0]<e[0])continue;const f=(e[0]-w[lo-1][0])/(w[lo][0]-w[lo-1][0]),ar=i=>w[lo-1][i]+(w[lo][i]-w[lo-1][i])*f;dx=Math.max(dx,Math.abs(ar(1)-e[1]));dy=Math.max(dy,Math.abs(ar(2)-e[2]));dsx=Math.max(dsx,Math.abs(ar(3)-e[3]));dsy=Math.max(dsy,Math.abs(ar(4)-e[4]))}}
  let kod=0;for(const [,x] of r){if(!x.basket)continue;const k=K.kodla({tohum:m.tohum,kar,saha,ad:'ece',no:23,renk:['#fff','#000','#f00'],olay:x.olay,sure:x.sure,karsi:null}),q=K.coz(k);if(q.hata||q.puan!=x.puan)cikti.push('KOD '+JSON.stringify(q).slice(0,200));kod=Math.max(kod,k.length)}
  cikti.push(`${kar}/${saha} karsilastirma ${kars} fark ${fark} (yildiz tavani ${yild}) en buyuk n ${enN} | atislar ${r.map(x=>x[1].at).join(',')} | puan ${r.map(x=>x[1].puan)} | yol farki m pota ${dx.toFixed(3)},${dy.toFixed(3)} sav ${dsx.toFixed(3)},${dsy.toFixed(3)} | kod ${kod} | uygun ${r.every(x=>x[1].uygun)}`)}
 return cikti.join('\n')}));console.log(err);await kapat()})()
