// node deneme/arma.js [resim yolu] : armaların büyük, 44 ve 28 piksel hali, kolluk dokuları
const {ac}=require('./lib.js');(async()=>{const {p,kapat}=await ac('',{w:790,h:660});await p.goto(new URL('deneme/arma.html',p.url()).href);await p.waitForTimeout(400);await p.screenshot({path:process.argv[2]||'arma.png'});await kapat()})()
