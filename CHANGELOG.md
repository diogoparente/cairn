# Changelog

Notable changes to dph. Versions follow semver: every release is a git tag `vX.Y.Z`, a GitHub release, and
the installed Hermes plugin updated in every profile (`scripts/release.sh`).

## v3.4.2 — 2027-01-01

- no pstack references; principles state their ideas directly

## v3.4.1 — 2027-01-01

- skills name no agent runtime; DPH_AGENT_CMD required

## v3.4.0 — 2027-01-01

- principles rebuilt on a short base of durable engineering principles; harness runtime-agnostic.

## v3.3.0 — 2027-01-01

- release tooling: CHANGELOG, scripts/release.sh, README releasing section

## v3.2.0 — 2027-01-01

- plugin layout: `plugin.json` (Agent Plugins v1) + `skills/dph-mode` + `skills/principle-*`.
- `dph-mode` is the mode (loop, rules, which principle to load); `principle-scalability`, `principle-ux`,
  `principle-security`, `principle-verification` are the four principles.
- Installed as a Hermes plugin (`hermes plugins install diogoparente/dph`), enabled on every profile;
  skill ids `dph:dph-mode` and `dph:principle-*`.
- Dashboard and docs in English; OG image and article at dpcodes.com/blog/dph.

## v3.0.0 — 2027-01-01

- Renamed the harness to **dph** (Diogo Parente's harness); repo `diogoparente/dph`, public.
- Four pillars added: scalability, UX, security, verification; `security-practices` folded into `security`.

## v2.1 — 2026-12-30

- Dashboard (`ui/`, Bun) + `docs/workflow.json`; the skill renamed harness.

## v2.0 — 2026-12-29

- Lean harness: only the workflow (`harness` + `security-practices`), templates, `scripts/observe.sh`.

## v1 — 2026-12-28 (tag `archive-v1-full`, commit 7e44b91)

- First try: 69 skills copied into the repo (later archived as bloated).
