/* Kaydın tek sahibi. Oyun iki sekmede açıksa yalnız son açılan yazar; yoksa eski sekme kapanırken yeni ilerlemeyi eskisiyle ezerdi.
   Bütün sonsaniye* anahtarları kaydet() ile yazılır. Sahipliği kaybeden sekme yeniden görününce kendini yeniler ve güncel kaydı okur.
   Uygulamada her yazış depo.js'e de gider (aynaKur); tarayıcıda ayna yoktur. */
import {YEREL} from './kopru.js';
const ANAHTAR = 'sonsaniye-sekme', ben = Math.random().toString(36).slice(2) + Date.now().toString(36); let ayna = null, indir = null;
try { localStorage.setItem(ANAHTAR, ben); } catch {}
/** Depo kapalıysa ya da silindiyse soru yoktur: bu sekme sahiptir */
export function sahibi() { try { const s = localStorage.getItem(ANAHTAR); return s == null || s === ben; } catch { return true; } }
/** f(anahtar, yazı): kalıcı depoya da yazar, kaydı aldıysa true döner. bosalt(): yazılanlar kalıcı depoya inince true */
export const aynaKur = (f, bosalt = indir) => { ayna = f; indir = bosalt; };
/** Şimdiye kadarki bütün yazışlar kalıcı depoda mı (söz). Satın alma ancak bundan sonra kapatılır; tarayıcıda beklenecek bir depo yoktur */
export const kalici = async () => indir ? indir() : !YEREL;
export function kaydet(anahtar, deger) {
  if (!sahibi()) return false; let oldu = true; try { localStorage.setItem(anahtar, deger); } catch { oldu = false; }
  return ayna?.(anahtar, String(deger)) || oldu;
}
if (typeof document != 'undefined') {
  const bak = () => { if (!document.hidden && !sahibi()) location.reload(); };
  document.addEventListener('visibilitychange', bak); addEventListener('focus', bak); addEventListener('pageshow', bak);
}
