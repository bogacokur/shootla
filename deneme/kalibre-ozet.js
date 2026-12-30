// node deneme/kalibre-ozet.js dik.json genis.json : rank-veri.js'teki CARPAN satırını üretir (log-log doğru uydurma)
const fs=require('fs'),[d,g]=process.argv.slice(2,4).map(f=>JSON.parse(fs.readFileSync(f))),B=['acemi','zayif','orta','iyi','usta'];
const med=a=>{const q=a.map(x=>x[0]).sort((x,y)=>x-y);return Math.max(1,q[q.length>>1])},L=Math.log,S=Object.keys(d),K=Object.keys(d.sokak);
const uydur=N=>{const n=N.length,x=N.map(p=>L(p[0]/200)),y=N.map(p=>L(p[1]/p[0])),mx=x.reduce((a,b)=>a+b)/n,my=y.reduce((a,b)=>a+b)/n,u=x.reduce((a,v,i)=>a+(v-mx)*(y[i]-my),0)/x.reduce((a,v)=>a+(v-mx)**2,0);return[+Math.exp(my-u*mx).toFixed(2),+u.toFixed(2)]};
const oz=(T,f)=>B.map(b=>f(T,b)),go=a=>Math.exp(a.reduce((s,v)=>s+L(v),0)/a.length),ref=b=>med(d.sokak.yedi[b]);
const kar={},saha={};
for(const k of K)kar[k]=uydur(B.map(b=>[ref(b),ref(b)*go(S.map(s=>med(d[s][k][b])/med(d[s].yedi[b])))]));for(const s of S)saha[s]=uydur(B.map(b=>[ref(b),ref(b)*go(K.map(k=>med(d[s][k][b])/med(d.sokak[k][b])))]));
const genis=g&&uydur(B.map(b=>[ref(b),ref(b)*go(S.flatMap(s=>K.map(k=>med(g[s][k][b])/med(d[s][k][b]))))]));
const y=o=>'{'+Object.entries(o).map(([k,v])=>`${k}: [${v.join(', ')}]`).join(', ')+'}';console.log(`  kar: ${y(kar)},\n  genis: [${genis}],`);
// uyum: çevrilmiş hedef gerçek ortancaya ne kadar yakın
let E=[];const c=(h,q)=>q[0]*(h/200)**q[1];for(const s of S)for(const k of K)for(const b of B){const h=ref(b);E.push([Math.abs(L(h*c(h,kar[k])*c(h,saha[s])/med(d[s][k][b]))),s,k,b])}E.sort((a,b)=>b[0]-a[0]);console.log('uyum hatası ortanca %',(Math.exp(E[E.length>>1][0])*100-100).toFixed(0),'en kötü %',(Math.exp(E[0][0])*100-100).toFixed(0),E[0].slice(1).join(' '));
