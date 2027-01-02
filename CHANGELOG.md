# Changelog

Notable changes to cairn. Versions follow semver: every release is a git tag `vX.Y.Z` and a GitHub release
(`scripts/release.sh`). Versioning starts at v0.0.1.

## v0.4.1 — 2027-01-02

- publish is out of cairn: a per-workflow fast-path, not a harness skill — removed cairn-publish, back to eight skills (three core + five principles)

## v0.4.0 — 2027-01-02

- cairn-publish: when the human says publish after a verification agent and the human accepted the change, run step 5 only — check the verified tree is the tree you land, land it, prove the live artifact, record once. No re-running gates, no re-ticking criteria, no story review.

## v0.3.0 — 2027-01-01

- skills live once: skills/core and skills/principles; no flat symlinks; agents read the folder directly (recursive skill scan)

## v0.2.1 — 2027-01-01

- story review is step 4b of the loop — no --story flag; cairn-story is a step skill, not a mode

## v0.2.0 — 2027-01-01

- story principle + story review (step 4b): a fresh reader rebuilds the goal from the commit series; judge compares to the PRD; discrepancies loop back (max 3 rounds); cairn-mode gains step 4b

## v0.1.0 — 2027-01-01

- renamed dph -> cairn: skills cairn-mode, cairn-interactive; CAIRN_AGENT_CMD; repo diogoparente/cairn

## v0.0.3 — 2027-01-01

- skills/ organised in core/ and principles/ (flat symlinks keep plugin discovery)

## v0.0.2 — 2027-01-01

- cairn --interactive: a grilling round (frontier questions with recommended answers) steers the loop; PRD gains a Decisions section

## v0.0.1 — 2027-01-01

- first release: cairn-mode + four principles (scalability, UX, security, verification), five-step loop, templates, dashboard — runtime-agnostic

