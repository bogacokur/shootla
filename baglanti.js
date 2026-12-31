/* Ayarlar'daki küçük bağlantılar: Gizlilik, Destek ve Reklam bildir (destek sayfasının reklam bölümü) telefonun tarayıcısında, Lisanslar oyunun içinde açılır.
   Yalnız uygulamada görünür (YEREL); web'de hiçbir şey yapmaz. Adresler yayin.js'ten gelir, adresi boş olan düğme görünmez.
     baglantiKur(tik)     açılışta bir kez (arayuz.js)          tik: düğme sesi */
import {YEREL} from './kopru.js';
import {YAYIN} from './yayin.js';
import {dil} from './dil.js';
const $ = i => document.getElementById(i);
let metin = '';
/** Yalnız https: ayar dosyasındaki bir yazım yanlışı başka bir şey açmasın */
export const adresMi = a => /^https:\/\/[^\s]+$/.test(String(a || ''));
export function baglantiKur(tik) {
  if (!YEREL) return; $('ayarBag').hidden = false;
  for (const [id, adres] of [['bagGizlilik', YAYIN.gizlilik], ['bagDestek', YAYIN.destek], ['bagReklam', YAYIN.destek]]) { const v = adresMi(adres); $(id).hidden = !v; if (v) $(id).addEventListener('click', e => { e.currentTarget.blur(); tik(); window.open(id == 'bagReklam' ? adres.split('#')[0] + (dil() == 'tr' ? '#reklam' : '#ad') : adres, '_blank'); }); }
  $('bagLisans').addEventListener('click', async e => {
    e.currentTarget.blur(); tik(); $('pAyar').hidden = true; $('pLisans').hidden = false;
    if (!metin) try { const y = await fetch('lisanslar.txt'); if (y.ok) metin = await y.text(); } catch (h) { console.error(h); }
    $('lisMetin').textContent = metin; $('lisMetin').scrollTop = 0;
  });
  $('pLisans').addEventListener('click', e => { if (e.target.id == 'pLisans' || e.target.closest('[data-kapat]')) { tik(); $('pLisans').hidden = true; } });
}
