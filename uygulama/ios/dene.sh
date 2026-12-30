#!/bin/bash
# Bulut Mac: derlenmiş denemeleri simülatörde koşar.  uygulama/ios/dene.sh <ad> -only-testing:...   (SIM ve RUNNER_TEMP iş akışından gelir)
# "SHOOTLA" ile başlayan satırlar denemelerin gördükleridir, çıktının sonunda ayrıca yazılır
set -uo pipefail
cd "$(dirname "$0")/App"; AD=$1; shift; C="$RUNNER_TEMP/$AD.txt"
xcrun simctl terminate "$SIM" "$(node -p 'require("../../ayar.json").kimlik')" 2>/dev/null; 
xcodebuild test-without-building -project App.xcodeproj -scheme App -destination "id=$SIM" -derivedDataPath "$RUNNER_TEMP/dd" \
  -parallel-testing-enabled NO -resultBundlePath "$RUNNER_TEMP/$AD.xcresult" "$@" 2>&1 | tee "$C" | xcbeautify --renderer github-actions; S=$?
echo "----- $AD: görülenler"; grep -aE 'SHOOTLA |[.]swift:[0-9]+: error|Test Case .*(passed|failed|skipped)' "$C" | cut -c1-400
exit $S
