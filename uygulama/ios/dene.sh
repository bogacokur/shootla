#!/bin/bash
# Bulut Mac: derlenmiş denemeleri simülatörde koşar.  uygulama/ios/dene.sh <ad> -only-testing:...   (SIM ve RUNNER_TEMP iş akışından gelir)
# "SHOOTLA" ile başlayan satırlar denemelerin gördükleridir, çıktının sonunda ayrıca yazılır.
# DENEYIS=2: ekrana dokunan denemeler (AppUITests) yavaş makinede zaman aşımına uğrayabilir, kalan bir kez daha koşar; ikisi de çıktıda görünür
# Hiçbir deneme başlamadıysa (deneme aracı simülatöre bağlanamadı) bir kez daha denenir; başlayıp kalan deneme yeniden denenmez
set -uo pipefail
cd "$(dirname "$0")/App"; AD=$1; shift; C="$RUNNER_TEMP/$AD.txt"; KIMLIK=$(node -p 'require("../../ayar.json").kimlik')
for i in 1 2; do
  xcrun simctl terminate "$SIM" "$KIMLIK" 2>/dev/null; rm -rf "$RUNNER_TEMP/$AD.xcresult"
  xcodebuild test-without-building -project App.xcodeproj -scheme App -destination "id=$SIM" -derivedDataPath "$RUNNER_TEMP/dd" \
    -parallel-testing-enabled NO -test-timeouts-enabled YES -default-test-execution-time-allowance 720 -maximum-test-execution-time-allowance 900 ${DENEYIS:+-retry-tests-on-failure -test-iterations $DENEYIS} -resultBundlePath "$RUNNER_TEMP/$AD.xcresult" "$@" 2>&1 | tee "$C" | xcbeautify --renderer github-actions; S=$?
  if [ $S = 0 ] || grep -q 'Test Case ' "$C"; then break; fi
  echo "::warning::$AD: deneme aracı başlamadı"; tail -30 "$C" | cut -c1-300
done
echo "----- $AD: görülenler"; grep -aE 'SHOOTLA |[.]swift:[0-9]+: error|Test Case .*(passed|failed|skipped)' "$C" | cut -c1-400
exit $S
