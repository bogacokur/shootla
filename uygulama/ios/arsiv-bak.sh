#!/bin/bash
# Bulut Mac: gerçek telefon için derlenen arşivin içi mağazaya uygun mu.  uygulama/ios/arsiv-bak.sh Shootla.xcarchive
set -euo pipefail
A="$1/Products/Applications/App.app"; KOK=$(cd "$(dirname "$0")/.." && pwd); H=0; dur() { echo "::error::$1"; H=1; }
[ -d "$A" ] || { echo "::error::App.app yok"; exit 1; }
al() { /usr/libexec/PlistBuddy -c "Print :$1" "$A/Info.plist" 2>/dev/null || true; }
ayar() { node -p "require('$KOK/ayar.json').$1"; }
echo "== Info.plist"; plutil -convert json -o - "$A/Info.plist" | node -e 'const p=JSON.parse(require("fs").readFileSync(0));p.SKAdNetworkItems=(p.SKAdNetworkItems||[]).length+" kimlik";console.log(JSON.stringify(p,null,1))'
[ "$(al CFBundleIdentifier)" = "$(ayar kimlik)" ] || dur "kimlik farklı"
[ "$(al CFBundleShortVersionString)" = "$(ayar surum)" ] || dur "sürüm farklı"
[ "$(al GADApplicationIdentifier)" = "$(ayar reklam.ios.uygulama)" ] || dur "reklam kimliği farklı"
[ "$(al MinimumOSVersion)" = 16.0 ] || dur "en düşük iOS farklı"
[ "$(al ITSAppUsesNonExemptEncryption)" = false ] || dur "şifreleme beyanı yok"
[ "$(al SKIncludeConsumableInAppPurchaseHistory)" = true ] || dur "satın alma geçmişi anahtarı yok"
[ "$(al UIDeviceFamily:0)" = 1 ] && [ -z "$(al UIDeviceFamily:1)" ] || dur "yalnız iPhone değil"
[[ "$(al NSUserTrackingUsageDescription)" = *Google* ]] || dur "izleme izni açıklaması yok ya da eski"
for d in en tr de es fr pt; do [[ "$(/usr/libexec/PlistBuddy -c "Print :NSUserTrackingUsageDescription" "$A/$d.lproj/InfoPlist.strings" 2>/dev/null || true)" = *Google* ]] || dur "$d izleme izni açıklaması yok ya da eski"; done
echo "== mimari"; lipo -archs "$A/App"; [ "$(lipo -archs "$A/App")" = arm64 ] || dur "mimari arm64 değil"
echo "== gizlilik dosyaları"; [ -f "$A/PrivacyInfo.xcprivacy" ] || dur "uygulamanın gizlilik dosyası yok"
find "$A" -name '*.xcprivacy' | sort | while read -r f; do echo "${f#"$A"/}"; plutil -lint -s "$f"; plutil -convert json -o - "$f" | cut -c1-700; echo; done
echo "== yetki dosyası (imzada girer)"; plutil -lint "$KOK/ios/App/App/App.entitlements"; plutil -p "$KOK/ios/App/App/App.entitlements"
echo "== gömülü çerçeve ve paketler"; ls "$A/Frameworks" 2>/dev/null || echo "gömülü çerçeve yok"; find "$A" -maxdepth 1 -name '*.bundle' -exec basename {} \;
echo "== WebView Native UI Engine kalmış mı"
if find "$1" -iname '*NativeUI*' | grep .; then dur "engine dosyası arşivde"; fi
find "$A" -type f \( -perm -u+x -o -name '*.dylib' \) | while read -r f; do file -b "$f" | grep -q Mach-O || continue; n=$(strings -a "$f" | grep -ciE 'NativeUIEngine|webview-native-ui|WebViewNativeUI|NativeUIDocument' || true); echo "${f#"$A"/}: $n iz"; [ "$n" = 0 ] || exit 3; done || dur "engine izi var"
echo "== oyun"; [ -f "$A/public/oyun.js" ] && grep -q 'DENEME = false' "$A/public/kayit.js" || dur "oyun eksik ya da deneme sürümü"; du -sh "$A" "$A/public"
[ $H = 0 ] && echo "arşiv tamam"; exit $H
