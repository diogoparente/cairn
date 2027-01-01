# Provenance

## v2 (lean)

Everything here is original:

- `skills/dph-mode/SKILL.md` — the mode: the loop and the four principles
- `skills/principle-scalability/SKILL.md`, `skills/principle-ux/SKILL.md`, `skills/principle-security/SKILL.md`, `skills/principle-verification/SKILL.md` — the principle checks
- `templates/` — repo brief, PRD, upgrades ledger
- `scripts/observe.sh` — step-1 facts helper
- `ui/` — the dashboard (server.ts + index.html)

## v1 (archived at tag `archive-v1-full`, commit 7e44b91)

v1 also carried 66 third-party skills copied in: 53 from `wondelai/skills` (commit
`436074a61568d7805e94607bdedec4a73784a6da`, MIT, © Wondel.ai sp. z o.o.) and 13 from the Hermes skill
library (MIT — Hermes Agent; parts adapted from obra/superpowers and gsd-build). They were removed from
v2's tree because the same skills stay installed in the global skill library; see the tag for the copies.

## pstack (base for the four principles)

The four `skills/principle-*` skills are built on the pstack principles (https://github.com/iap/pstack,
MIT, © Lauren Tan (@poteto) + Iko (@iap)). They are restated and combined for dph's four pillars:

- `principle-scalability` ← principle-foundational-thinking, principle-model-the-domain,
  principle-boundary-discipline, principle-explain-the-number, principle-make-operations-idempotent,
  principle-separate-before-serializing-shared-state, principle-type-system-discipline
- `principle-ux` ← principle-experience-first, principle-exhaust-the-design-space,
  principle-minimize-reader-load, principle-attack-the-premise, principle-laziness-protocol
- `principle-security` ← principle-boundary-discipline, principle-type-system-discipline,
  principle-attack-the-premise, principle-encode-lessons-in-structure, principle-fix-root-causes
- `principle-verification` ← principle-prove-it-works, principle-test-behavior-not-implementation,
  principle-sequence-verifiable-units, principle-encode-lessons-in-structure, principle-fix-root-causes,
  principle-explain-the-number
