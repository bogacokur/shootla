// node uygulama/magaza/metin-yap.js : mağaza yazılarını denetler (Apple sınırları) ve kopyalanacak METIN-TR.md, METIN-EN.md dosyalarını yazar. Kaynak: metin.json
const fs=require('fs'),path=require('path'),M=JSON.parse(fs.readFileSync(path.join(__dirname,'metin.json'),'utf8'));let kotu=0;
const bayt=s=>Buffer.byteLength(s),harf=s=>[...s].length,T=(ad,n,en,az=1)=>{const ok=n<=en&&n>=az;if(!ok)kotu++;console.log(ok?'tamam':'HATA ',ad,`${n}/${en}`);return `${n}/${en}`};
// başka marka, lig, oyuncu adı ve şapkalı a bulunmasın
const YASAK=/\b(nba|wnba|euroleague|fiba|2k|jordan|curry|lebron|nike|adidas|jam|android|google play)\b|[âÂ\ufffd]/i;
for(const d of ['tr','en']){const m=M[d],o={ad:T(d+' ad',harf(m.ad),30,2),alt:T(d+' alt başlık',harf(m.altBaslik),30),tan:T(d+' tanıtım',harf(m.tanitim),170),ana:T(d+' anahtar (bayt)',bayt(m.anahtar),100),ac:T(d+' açıklama',harf(m.aciklama),4000,200),ye:T(d+' yenilik',harf(m.yenilik),4000)};
 for(const k of m.anahtar.split(','))if(harf(k)<3||k!=k.trim()||(m.ad+' '+m.altBaslik).toLocaleLowerCase(d).split(' ').includes(k)){kotu++;console.log('HATA  anahtar',k)}
 for(const [id,[a,b]] of Object.entries(m.satin)){T(`${d} ${id} ad`,harf(a),30,2);T(`${d} ${id} açıklama`,harf(b),45)}
 const y=JSON.stringify(m).match(YASAK);if(y){kotu++;console.log('HATA  yasak kelime',y[0])}
 const tr=d=='tr';fs.writeFileSync(path.join(__dirname,`METIN-${d.toUpperCase()}.md`),`# ${tr?'Mağaza yazıları: Türkçe':'Store text: English'}\n\nBu dosya metin.json'dan üretilir (node uygulama/magaza/metin-yap.js). Kutulardaki yazıları App Store Connect'e olduğu gibi yapıştır.\n\n`+[['Name (ad)',o.ad,m.ad],['Subtitle (alt başlık)',o.alt,m.altBaslik],['Promotional Text',o.tan,m.tanitim],['Keywords (bayt olarak sayılır)',o.ana,m.anahtar],['Description',o.ac,m.aciklama],["What's New (ilk sürümde sorulmaz)",o.ye,m.yenilik]].map(([a,n,x])=>`## ${a}: ${n}\n\n\`\`\`text\n${x}\n\`\`\`\n`).join('\n')+`\n## In-App Purchases\n\n| Product ID | Display Name (30) | Description (45) |\n|---|---|---|\n${Object.entries(m.satin).map(([i,[a,b]])=>`| ${i}${i=='reklamsiz'?(tr?' (1.1 ile, şimdi oluşturma)':' (with 1.1, do not create now)'):''} | ${a} | ${b} |`).join('\n')}\n`)}
// sayaç açıksa nottaki SUNUCU cümlesinin yerine incelemeSayac geçer; o hali de sınıra sığmalı
const SUNUCU='We run no server.';T('inceleme notu (bayt)',bayt(M.inceleme),4000);T('inceleme notu, sayaçlı (bayt)',bayt(M.inceleme.replace(SUNUCU,()=>M.incelemeSayac)),4000);if(M.inceleme.split(SUNUCU).length!=2){kotu++;console.log('HATA  notta bir kez geçmeli:',SUNUCU)}
fs.writeFileSync(path.join(__dirname,'INCELEME-NOTU.md'),`# App Review notu

Bu dosya metin.json'dan üretilir (node uygulama/magaza/metin-yap.js). Not metin.json'da, alttaki liste metin-yap.js'te değiştirilir.
App Store Connect > sürüm sayfası > App Review Information > Notes kutusuna yapıştır. "Sign-in required" kutusu işaretsiz kalır.
Aşağıdaki kutu, günlük sayaç KAPALIYKEN (\`ayar.json\` > \`sayac\` boş) doğrudur. Sayaç açıksa "Sayaç açıksa" bölümündeki değişikliği yap.
Birleştirmeden sonra düğme yerleri değiştiyse burası da değişmeli.

\`\`\`text
${M.inceleme}
\`\`\`

## Sayaç açıksa: tek cümle değişir

\`ayar.json\` > \`sayac\` doluysa DATA bölümündeki **"${SUNUCU}"** cümlesini sil, yerine bunu yapıştır:

\`\`\`text
${M.incelemeSayac}
\`\`\`

## Göndermeden önce bak

- "Settings > Report an ad" düğmesi yalnız destek adresi yazılı sürümde görünür. 9b'deki sürümde açıldığını gör.
- Google'ın reklamının üstünde kendi bildirme düğmesi varsa nota ancak gözünle gördükten sonra ekle. Bugün yazılı değil, çünkü görülmedi.
- İzleme sorusu gerçek AdMob kimlikli sürümde çıkmalı. Çıkmıyorsa gönderme; önce AdMob'daki mesajlara bak.
`);
console.log(kotu+' hata');process.exit(kotu?1:0);
