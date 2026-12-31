#!/bin/bash
# Bulut Mac: sonuç dosyalarındaki ekran görüntülerini çıkarır, küçültüp çıktıya da yazar (dosya indirilemeyen yerden de görülebilsin).
# Çıktıdan geri çevirme: node uygulama/ios/resim-oku.js cikti.txt klasor
set -uo pipefail
H="$RUNNER_TEMP/resim"; mkdir -p "$H"
yaz() { echo "RESIM $1 $(base64 -i "$RUNNER_TEMP/k.jpg" | tr -d '\n' | fold -w 4000 | sed '2,$s/^/RESIM+ /')"; }
# simctl ile doğrudan alınanlar (iPad)
for f in "$H"/*.png; do [ -f "$f" ] && sips -s format jpeg -s formatOptions 50 -Z 760 "$f" --out "$RUNNER_TEMP/k.jpg" >/dev/null 2>&1 && yaz "$(basename "$f" .png)"; done
for r in "$RUNNER_TEMP"/*.xcresult; do
  [ -d "$r" ] || continue; A=$(basename "$r" .xcresult); xcrun xcresulttool export attachments --path "$r" --output-path "$H/$A" >/dev/null || continue
  node -e 'const m=JSON.parse(require("fs").readFileSync(process.argv[1]+"/manifest.json"));for(const t of m)for(const a of t.attachments||[])if(/\.(png|jpe?g|heic)$/i.test(a.exportedFileName))console.log(a.exportedFileName+"\t"+(a.suggestedHumanReadableName||"x").replace(/_\d+_[0-9A-F-]{36}|\.\w+$/g,"").replace(/[^\w-]/g,"-"))' "$H/$A" |
  while IFS=$'\t' read -r f ad; do
    # App Store formlarına da konabilecek birkaç ekran tam boy yazılır, ötekiler küçük
    case "$A.$ad" in icten.22-*|icten.23-*|ekranlar.1-*|ekranlar.4-*|ekranlar.8-*) B="-s formatOptions 80";; *) B="-s formatOptions 50 -Z 760";; esac
    sips -s format jpeg $B "$H/$A/$f" --out "$RUNNER_TEMP/k.jpg" >/dev/null 2>&1 || continue
    yaz "$A.$ad"
  done
done
exit 0
