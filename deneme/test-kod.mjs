import {kodla,kisaKod,coz,adTemizle,adGoster,EN,KARLAR,SAHALAR,makul} from '../kod.js';
import {dilHazir} from '../dil.js';await dilHazir;
import {haftaNo,haftaAdi,haftaKalan,haftaTanimi} from '../tekrar.js';
import assert from 'assert';
let rs=7;const R=()=>(rs=rs*16807%2147483647)/2147483647;
const oyun=N=>{let t=0,s=0;const o=[];for(let i=0;i<N;i++){t+=.9+R()*2.6;s=R()<.12?1:s+1;const k=s>=9?4:s>=6?3:s>=3?2:1;o.push([t,(R()<.3?3:2+(R()<.5))*k*(R()<.08?2:1)])}return{tohum:R()*2**28>>>0,kar:KARLAR[R()*6|0],saha:SAHALAR[R()*SAHALAR.length|0],ad:'şükrü öğün',no:R()*100|0,renk:['#ff5a36','#1b0f2b','#fff3dc'],olay:o,sure:t+3,karsi:R()<.5?{ad:'wwwwwwwwww',puan:777}:null}};
const top=o=>o.olay.reduce((a,x)=>a+x[1],0);
for(const N of [1,10,40,80,112,160,255]){let mx=0,hata=0,kabalik=0;for(let i=0;i<200;i++){const o=oyun(N),k=kodla(o);assert(k,'sigmadi '+N);assert(/^m-[0-9A-Za-z]+$/.test(k));mx=Math.max(mx,k.length);const c=coz('Bak https://x.y/z#'+k+' hadi');assert(!c.hata,c.hata+' '+N);assert.equal(c.puan,top(o));assert.equal(c.tohum,o.tohum);assert.equal(c.ad,o.ad);assert.equal(c.no,o.no);assert.equal(c.basket,N);assert.deepEqual(c.karsi,o.karsi);
 for(const [t,p] of c.olay){let g=0;for(const [a,b] of o.olay)if(a<=t+1e-9)g+=b;hata=Math.max(hata,Math.abs(g-p));}kabalik=Math.max(kabalik,o.olay.length/c.olay.length);
 const kk=kisaKod({...o,puan:top(o)}),d=coz(kk.toLowerCase());assert.equal(d.tohum,o.tohum);assert.equal(d.puan,top(o))}console.log('basket',N,'en uzun',mx,'kume',kabalik)}
// bozma
let gec=0,n=0;for(let i=0;i<20000;i++){const k=kodla(oyun(30)),j=2+(R()*(k.length-2)|0),h='0123456789abcXYZ'[R()*16|0];if(k[j]==h)continue;n++;if(!coz(k.slice(0,j)+h+k.slice(j+1)).hata)gec++}console.log('tek harf bozuk',n,'gecen',gec);
gec=0;for(let i=0;i<30000;i++){let s='m-';const l=20+R()*200|0;for(let j=0;j<l;j++)s+='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'[R()*62|0];if(!coz(s).hata)gec++}console.log('rastgele kod gecen',gec);
gec=0;for(let i=0;i<30000;i++){let s='';for(let j=0;j<12;j++)s+='0123456789ABCDEFGHJKMNPQRSTVWXYZ'[R()*32|0];if(!coz(s).hata)gec++}console.log('rastgele kisa gecen',gec,'/30000');
// olmayacak gidisler (saglamasi dogru)
const b=oyun(20);for(const [ad,ol,su] of [['hizli',Array.from({length:60},(_,i)=>[i*.1,4]),10],['pahali',[[2,40]],5],['bosluk',[[2,2],[200,2]],210],['sisik',Array.from({length:20},(_,i)=>[i*2+1,40]),50],['sure',[[2,2]],300]])console.log(ad,coz(kodla({...b,olay:ol,sure:su})));
for(const x of ['',' ','abc','m-','<script>alert(1)</script>','m-'+'z'.repeat(9999),null,{},'ðŸ']) assert(coz(x).hata,x);
for(const x of ['İSMAİL','ırmak','<b>x</b>','Ali  Can','AMK','s1kt1r','Ayşegül Yılmaz','Sikke','Amca','Çağrı','😀😀','iyi 7','âli','Picasso'])console.log(JSON.stringify(x),JSON.stringify(adTemizle(x)),adGoster(adTemizle(x)));
const m=Date.UTC(2026,11,27,20,59,59);console.log(haftaNo(m),haftaNo(m+1000),haftaAdi(haftaNo(m)),'|',haftaAdi(haftaNo(m+1000)),haftaKalan(m),haftaKalan(m+1000));
console.log([0,1,2,3,4,5,6].map(i=>{const t=haftaTanimi(2973+i);return t.kar+'/'+t.saha}).join(' '),new Set(Array.from({length:24},(_,i)=>{const t=haftaTanimi(i);return t.kar+t.saha})).size);
