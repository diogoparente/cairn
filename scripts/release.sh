#!/usr/bin/env bash
# Release a new cairn version.
#
#   scripts/release.sh 3.3.0 "one-line summary"
#
# Does: bump plugin.json, prepend CHANGELOG.md, commit + tag vX.Y.Z, push main + tag,
# create the GitHub release, then update the installed plugin in every Hermes profile.
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION="${1:?usage: scripts/release.sh <x.y.z> [summary]}"
shift || true
NOTES="${*:-}"
PROFILES=(default slottie-orchestrator carrero financy imager lusit)

[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "!! version must be x.y.z"; exit 1; }
CUR=$(python3 -c 'import json;print(json.load(open("plugin.json"))["version"])')
if [ "$VERSION" = "$CUR" ] || [ "$(printf '%s\n%s\n' "$CUR" "$VERSION" | sort -V | tail -1)" != "$VERSION" ]; then
  echo "!! $VERSION is not greater than the current $CUR"; exit 1
fi
[ "$(git rev-parse --abbrev-ref HEAD)" = "main" ] || { echo "!! release from main"; exit 1; }
git diff --quiet && git diff --cached --quiet || { echo "!! working tree not clean — commit first"; exit 1; }
git pull --ff-only -q origin main

python3 - "$VERSION" <<'PY'
import json, sys
v = sys.argv[1]
d = json.load(open("plugin.json"))
d["version"] = v
with open("plugin.json", "w") as f:
    json.dump(d, f, indent=2, ensure_ascii=False); f.write("\n")
PY

python3 - "$VERSION" "$NOTES" <<'PY'
import sys, re
v, notes = sys.argv[1], sys.argv[2].strip()
date = __import__("datetime").date.today().isoformat()
path = "CHANGELOG.md"
t = open(path).read()
section = f"## v{v} — {date}\n\n" + (f"- {notes}\n" if notes else "- (no notes)\n") + "\n"
m = re.search(r"^## ", t, re.M)
t = (t[:m.start()] + section + t[m.start():]) if m else t.rstrip() + "\n\n" + section
open(path, "w").write(t)
PY

git add plugin.json CHANGELOG.md
git commit -q -m "release: v$VERSION"
git tag -a "v$VERSION" -m "cairn v$VERSION"
git push -q origin main
git push -q origin "v$VERSION"
echo "✓ pushed v$VERSION"

if command -v gh >/dev/null 2>&1; then
  gh release create "v$VERSION" --title "v$VERSION" \
    --notes "${NOTES:-cairn v$VERSION}" || echo "!! GitHub release not created (continuing)"
fi

for p in "${PROFILES[@]}"; do
  if [ "$p" = default ]; then
    hermes plugins update cairn --yes >/dev/null 2>&1 || hermes plugins update cairn >/dev/null 2>&1 || true
  else
    hermes -p "$p" plugins update cairn --yes >/dev/null 2>&1 || hermes -p "$p" plugins update cairn >/dev/null 2>&1 || true
  fi
done

echo "— installed versions:"
for p in "${PROFILES[@]}"; do
  if [ "$p" = default ]; then
    v=$(hermes plugins show cairn 2>&1 | grep -o "cairn v[0-9.]*" | head -1)
  else
    v=$(hermes -p "$p" plugins show cairn 2>&1 | grep -o "cairn v[0-9.]*" | head -1)
  fi
  echo "  $p: $v"
done
