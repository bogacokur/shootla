/* Uygulamanın açılışı; tarayıcı bu dosyayı kullanmaz (index.html oyunu doğrudan açar, uygulama/paket.js burayı bağlar).
   Kayıt, oyun dosyaları yüklenmeden ÖNCE yerine konur: bütün modüller localStorage'ı daha yüklenirken okur. Depo ne yaparsa yapsın oyun açılır. */
import {hazirla} from './depo.js';
try { await hazirla(); } catch (e) { console.error(e); }
await import('./dil.js'); await import('./oyun.js');
