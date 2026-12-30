/* Telefon uygulamasının köprüsü. Tarayıcıda her şey "yok" der ve oyun eskisi gibi çalışır.
     YEREL                 uygulamanın içinde miyiz (Capacitor)      ORTAM  'ios' | 'android' | 'web'
     eklenti('AdMob')      yerel eklenti ya da null. Denemelerde window.SahteEklenti = {AdMob: {...}} ve window.SahteYerel = 'ios' ile taklit edilir */
const C = typeof window != 'undefined' && window.Capacitor, sahte = typeof window != 'undefined' && window.SahteYerel || '', bellek = new Map();
export const YEREL = !!sahte || !!C?.isNativePlatform?.(), ORTAM = sahte || (YEREL ? C.getPlatform() : 'web');
export function eklenti(ad) {
  if (!YEREL) return null; if (sahte) return window.SahteEklenti?.[ad] || null; if (bellek.has(ad)) return bellek.get(ad);
  let e = null; try { e = C.isPluginAvailable?.(ad) === false ? null : C.registerPlugin(ad); } catch (h) { console.error(h); } bellek.set(ad, e); return e;
}
