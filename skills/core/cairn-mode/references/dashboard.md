# Harness dashboard — state, API and test recipe

`ui/server.ts` (Bun, no deps) + `ui/index.html` (one file, no build). Serves on `WORKFLOW_PORT` (4321),
scans `WORKFLOW_ROOT` (default `~/projects`) for directories containing `.git`.

## State — `<repo>/docs/workflow.json`

```json
{ "cycle": 3, "slug": "checkout-drop-off", "gap": "…", "evidence": "…", "step": 2,
  "branch": "feat/checkout-drop-off",
  "gates": { "typecheck": "0", "lint": "0", "test": "144 pass", "build": "0" },
  "updated": "2026-12-17T14:20:00Z" }
```

`step` is 0-based: 0 Frame · 1 Spec · 2 Build · 3 Verify · 4 Land & record. Written by the agent (rule 8) and
by the UI. Template: `templates/docs/workflow.json`.

## Endpoints

| Method | Path | Body / query | Returns |
|---|---|---|---|
| GET | `/api/repos` | — | `[{name, state}]` for every git repo under the root |
| GET | `/api/repo?repo=<name>` | — | `{repo, state, ledger, prds, run}` — `ledger` is raw `docs/upgrades.md`, `prds` newest-first, `run` is null or `{pid, started, log}` |
| POST | `/api/state` | `{repo, patch}` | merges the whitelisted keys (cycle, slug, gap, evidence, step, branch, gates) and stamps `updated` |
| POST | `/api/run` | `{repo, prompt}` | spawns the command in `CAIRN_AGENT_CMD` (required; the prompt is its last argument) with `use cairn — <repo>: <prompt>` and cwd = the repo, detached, stdout+stderr → `/tmp/cairn-run-<repo>.log`; 409 while a run is alive |
| GET | `/api/log?repo=<name>` | — | last 4 000 chars of the run log |

`repo` is always validated against the scanned list before any path is built.

## Testing without launching a real agent run

1. `WORKFLOW_ROOT=/tmp/wf-demo WORKFLOW_PORT=4399 PATH=/tmp/fakebin:$PATH bun ~/projects/cairn/ui/server.ts`
2. `/tmp/wf-demo/demo/.git/` (a directory is enough) plus `docs/workflow.json`, `docs/upgrades.md`, `docs/prd/`.
3. `/tmp/fakebin/<agent>` → `#!/bin/sh` + `echo "fake-agent: $@"`, `chmod +x` — `<agent>` is the first word of `CAIRN_AGENT_CMD`.
4. `curl -X POST -H 'content-type: application/json' -d '{"repo":"demo","prompt":"x"}' localhost:4399/api/run`
   then `curl localhost:4399/api/log?repo=demo` → proves the spawn and log path with no model call.

## Behaviour the page already has

- Stepper click → `POST /api/state {step}`; fields save on `change`; **New cycle** bumps `cycle`, clears
  the rest, sets `step: 0`.
- Polls `/api/repo` every 3 s and re-renders unless an input/textarea has focus.
- Request box: **Copy prompt** copies `use cairn — <repo>: <request>`; **Run agent** POSTs `/api/run`.
- Ledger table parsed from the markdown table in `docs/upgrades.md` (header + rows after the `---` line).
