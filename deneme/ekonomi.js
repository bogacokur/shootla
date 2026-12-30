// node deneme/ekonomi.js [günde oyun=8] : sıfırdan başlayan oyuncu 21 günde ne kadar yıldız ve elmas biriktirir (harcamadan). DENEME kapalı, gerçek ödül yolları.
const {ac}=require('./lib.js'),{bot}=require('./bot.js');const N=+process.argv[2]||8,GUN=21;
const TARIH=`(()=>{const D=Date;window.KAY=0;window.Date=class extends D{constructor(...a){super(...(a.length?a:[D.now()+KAY]))}static now(){return D.now()+KAY}}})()`;
(async()=>{await Promise.all(['acemi','zayif'].map(async b=>{const {p,kapat}=await ac('',{w:390,h:844,init:TARIH,kapali:true});await p.evaluate(bot);await p.evaluate(()=>{BEC.acemi={hata:.2,dus:1.5,ong:0,pay:0,av:0,zam:.1}});
const r=await p.evaluate(async([b,N,GUN])=>{const o=oyun,L=[],kar={};for(let g=1;g<=GUN;g++){let y0=o.K.yildiz;
 for(let i=0;i<N;i++){const k=o.K.acik[(g*N+i)%o.K.acik.length];oynaOyun(k,b)}o.evGit();
 if(document.getElementById('bGunluk').hidden==false){o.gunluk.ac();if(o.gunluk.durum().hazir)document.getElementById('gunAl').click();o.gunluk.kapat()}
 for(const id in o.KARAKTERLER)if(!o.K.acik.includes(id)&&o.K.yildiz>=o.KARAKTERLER[id].fiyat){o.K.yildiz-=o.KARAKTERLER[id].fiyat;o.K.acik.push(id);kar[id]=g}
 L.push([g,o.form.F.elmas(),o.K.yildiz,o.Rk.durum('tek').ad]);KAY+=864e5;await new Promise(r=>setTimeout(r,5))}return{L,kar,esya:JSON.parse(localStorage.getItem('sonsaniye-forma')).sahip}},[b,N,GUN]);
console.log(b,'günde',N,'oyun. gün: elmas (birikmiş) / yıldız (karakterleri alınca kalan) / rank\n  '+r.L.map(x=>`${x[0]}: ${x[1]} / ${x[2]} / ${x[3]}`).join('\n  '),'\n  karakter günleri',JSON.stringify(r.kar),'\n  kazanılan eşya',r.esya.join(' '));await kapat()}))})()
