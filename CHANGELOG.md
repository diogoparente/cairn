# Changelog

Notable changes to cairn. Versions follow semver: every release is a git tag `vX.Y.Z`, a GitHub release, and
the installed plugin updated in every profile (`scripts/release.sh`). Versioning starts at v0.0.1.

## v0.3.0 — 2027-01-01

- skills live once: skills/core and skills/principles; no flat symlinks; Hermes reads the folder through skills.external_dirs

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

