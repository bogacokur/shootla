/* Uygulama kabuğu: telefonun oyuna haber verdikleri. Tarayıcıda hiçbir şey yapmaz.
     kabukKur({arkaya(), one(), geri() -> bool})
       arkaya   bildirim perdesi, arama, uygulama değiştirme ya da arka plan: oyun durur, ses susar, kayıt yazılır
       one      öne dönüldü: ses geri açılır, oyun duraklatma ekranında bekler
       geri     Android'in geri tuşu (iPhone'da yoktur). false dönerse kapatılacak bir şey yok demektir, uygulama küçülür
     paylas(yazı) -> 'oldu' | 'vazgecti' | 'yok'     telefonun paylaş menüsü */
import {YEREL, eklenti} from './kopru.js';
let mesgul = false;
export function kabukKur({arkaya, one, geri}) {
  const A = YEREL && eklenti('App'); if (!A) return; let arkada = false;
  const git = () => { if (!arkada) { arkada = true; arkaya(); } }, gel = () => { if (arkada) { arkada = false; one(); } };
  const ekle = (ad, f) => { try { A.addListener(ad, f)?.catch?.(() => {}); } catch (e) { console.error(e); } };
  ekle('appStateChange', d => d?.isActive ? gel() : git()); ekle('pause', git); ekle('resume', gel);
  ekle('backButton', () => { if (!geri()) try { A.minimizeApp()?.catch?.(() => {}); } catch {} });
}
export const paylasVar = () => YEREL && !!eklenti('Share');
/** iPhone vazgeçince hata döndürür ("Share canceled"): bu bir arıza değildir */
export async function paylas(yazi) {
  const S = YEREL && eklenti('Share'); if (!S) return 'yok'; if (mesgul) return 'vazgecti'; mesgul = true;
  try { await S.share({text: yazi}); return 'oldu'; } catch (e) { return /cancel|progress/i.test(e?.message || e) ? 'vazgecti' : 'yok'; } finally { mesgul = false; }
}
