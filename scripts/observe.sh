#!/usr/bin/env bash
# Observe helper for the recursive-upgrade loop: gathers the facts for phase 1.
# usage: observe.sh [repo-path]
set -euo pipefail

repo="${1:-.}"
cd "$repo"

echo "# observe — $(date -u +%F) — $(basename "$PWD")"
echo

echo "## git"
git status -sb 2>/dev/null | head -5 || true
git log -3 --date=short --format='- %h %ad %s' 2>/dev/null || true
echo

echo "## gates (scripts in package.json)"
if [ -f package.json ]; then
  node -e '
    const p = require("./package.json");
    const s = p.scripts || {};
    for (const k of Object.keys(s))
      if (/typecheck|lint|test|build|check|dev/.test(k)) console.log(`${k}: ${s[k]}`);
  ' 2>/dev/null || echo "(node not available)"
else
  echo "(no package.json)"
fi
echo

echo "## readiness"
if [ -f docs/readiness.json ]; then
  python3 - <<'PY' 2>/dev/null || head -40 docs/readiness.json
import json
d = json.load(open("docs/readiness.json"))
print(json.dumps(d, indent=1)[:1500])
PY
else
  echo "(no docs/readiness.json)"
fi
echo

echo "## ledger (last 12 lines)"
tail -n 12 docs/upgrades.md 2>/dev/null || echo "(no docs/upgrades.md — copy templates/docs/upgrades.md)"
echo

echo "## harness audit"
echo "npx @wondelai/harness-audit --format json   # 30 deterministic checks, no telemetry"
