// node uygulama/sayfalar/yayina-koy.js <site klasörü> : üç sayfayı oyunun sitesinin köküne yazar. ayar.json > sayac boşsa sayaç anlatımı çıkar. app-ads.txt yalnız kendi yayıncı numaran yazılıysa konur
//   ayar.json > sayac değişince yeniden çalıştırılır: canlı sayfa ile uygulama aynı şeyi söylemeli
const fs=require('fs'),path=require('path'),[H]=process.argv.slice(2);if(!H||!fs.existsSync(path.join(H,'oyun.js'))){console.log('Site klasörünü ver');process.exit(1)}
const sayac=!!String(JSON.parse(fs.readFileSync(path.join(__dirname,'../ayar.json'),'utf8')).sayac||'').trim();
for(const f of ['gizlilik.html','destek.html','kosullar.html']){let s=fs.readFileSync(path.join(__dirname,f),'utf8');if(/<mark>/.test(s)){console.log('DUR: doldurulmamış yer',f);process.exit(1)}
 s=sayac?s.replace(/<!--\/?sayac-->/g,''):s.replace(/<!--sayac-->[\s\S]*?<!--\/sayac-->/g,'');s=s.replace(/<!--[\s\S]*?-->\n?/g,'');fs.writeFileSync(path.join(H,f),s)}
const a=fs.readFileSync(path.join(__dirname,'app-ads.txt'),'utf8');if(!/pub-0{16}/.test(a))fs.writeFileSync(path.join(H,'app-ads.txt'),a);console.log('yazıldı, sayaç anlatımı',sayac?'var':'yok');
