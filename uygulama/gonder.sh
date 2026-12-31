#!/bin/bash
# Uygulama kaynağının anlık halini herkese açık depodaki `uygulama` koluna koyar (yalnız o kola; `main` = deneme sayfası, dokunulmaz).
# Geçmiş gitmez. Sahibine özel belgeler (OZEL) gitmez; kişisel bilgi ya da anahtar bulunursa durur.  Kullanım: uygulama/gonder.sh "ileti" [--kuru]
set -euo pipefail
cd "$(dirname "$0")/.."
OZEL=(uygulama/REHBER.md uygulama/SOZLESME.md uygulama/OLCUM-ONERI.md uygulama/SAYAC-REHBER.md uygulama/magaza/FORM-CEVAPLARI.md)
[ -z "$(git status --porcelain)" ] || { echo "Önce commit"; exit 1; }
DEPO=https://github.com/bogacokur/shootla; G=$(mktemp -d); trap 'rm -rf "$G"' EXIT
git archive HEAD | tar -x -C "$G"
for f in "${OZEL[@]}"; do rm -f "$G/$f"; done
if grep -rnIiE '@gmail|@hotmail|@icloud|BEGIN [A-Z ]*PRIVATE KEY-----.|ghp_[a-z0-9]{10}|github_pat_|AKIA[0-9A-Z]{12}|AIza[0-9A-Za-z_-]{20}|avukatl' "$G" --exclude=gonder.sh --exclude=lisanslar.txt | grep -v "bogamestation@gmail"; then echo "DUR: özel bilgi olabilir"; exit 1; fi
if find "$G" -name '*.p8' -o -name '*.p12' -o -name '*.mobileprovision' -o -name '.env*' | grep .; then echo "DUR: anahtar dosyası"; exit 1; fi
cd "$G"; git init -q -b uygulama; git config user.name Claude; git config user.email noreply@anthropic.com
if git fetch -q --depth 1 "$DEPO" uygulama 2>/dev/null; then git reset -q --soft FETCH_HEAD; fi
git add -A; git diff --cached --stat | tail -1
if [ "${2:-}" = --kuru ]; then exit 0; fi
git commit -qm "$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RfXK8hdn44Y6z77gTAAD3C"
git push "$DEPO" uygulama:uygulama
