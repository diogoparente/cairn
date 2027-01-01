# hermes-security scan — driving it from Hermes

The official `hermes-security` plugin reviews a repository as a state machine behind `security_scan_*`
tools. The plugin ships its own skills (`hermes-security:security-audit`, `:security-diff-review`,
`:threat-model`, `:validate-finding`, `:fix-finding`, `:verify-fix`, `:define-security-policy`) — load
`skill_view('hermes-security:security-audit')` first; that file owns the method. What follows is the
parent-side mechanics that the plugin docs assume you already know.

## Install and enable

```bash
hermes plugins install hermes-security --enable     # official catalog entry, needs Hermes >= 0.21.5
hermes plugins list --json | grep hermes-security   # key is hermes-security, source catalog:official@…
```

- The reload line says `deferred: tools (next session)` — the nine `security_scan_*` tools are still
  reachable in the same session: `tool_search` finds them in the deferred catalog, `tool_describe`
  loads their schemas. The plugin skills appear immediately as `hermes-security:*`.
- Desktop page is opt-in: Capabilities → Plugins → Rescan → enable **Security** (same as any disk plugin).
- No API key or env var. First scan downloads a pinned osv-scanner (~55 MB, SHA-checked) into the
  profile's plugin data dir for the lockfile advisory check (`HERMES_SECURITY_DEPENDENCY_CHECK=off` skips it).

## Start

```
security_scan_start(path="/abs/repo", mode="standard", context="what the app is; focus areas")
```

- `context` is passed unchanged to every worker as untrusted data — write the app description and
  focus areas there (tenant isolation, authz in actions/route handlers, public endpoints, webhooks,
  uploads, secrets). `scope=[...]` limits folders for a large repo; `mode` is `standard` | `diff` | `deep`;
  `allow_tests=True` only when the user asked for repros.
- The start result is likely truncated → `security_scan_get(scan_id, section="summary")` gives scanId,
  root, `snapshotDigest`, `workDir`, `methodologyVersion`, `schedule` (`maxParallelWorkers` 10, `slots`),
  `packetCount` and `dependencyCheck` (advisories are leads, not findings). Then `section="next"`:
  the pending items, each with `packetId`, `role` (baseline / investigator / validator), `review`
  (area / flow / control / second / remainder), `attemptId`. Re-read `next` after every batch.
- Reference: a 1,115-file / 652k-line Next.js + Drizzle + Better Auth monorepo produced **68 packets**;
  first pool of 10 ran ~6 min. Budget accordingly (subagent tokens are the cost).

## Dispatch the worker pool with delegate_task

- Pool size = `slots` (10) = `delegation.max_concurrent_children` in this config. `delegate_task` with a
  `tasks` array of up to 10 → one completion message per call; when it arrives, read `next` again and
  dispatch the next 10 pending items. Each pool takes ~1–6 min (68 packets = 7 pools). One-line
  status of the pool to the user per completion, not a replay of the summaries — they are long.
- **The goal MUST carry these lines verbatim** — the plugin parses the goal to track which worker is
  running and requeues one that ends without a saved result:
  ```
  scanId: scan_<24hex>
  attemptId: att_<from next>
  workerRole: baseline | investigator | validator
  packetId: pkt_<from next>        # null for validators
  candidateIds: none                # validator: the candidate IDs it must check
  ```
- Keep the rest of the goal short and point, don't inline: the worker reads
  `~/.hermes/plugins/hermes-security/references/worker-packet.md` (result JSON shape, citation rules)
  plus `core-scan.md`, `finding-details.md`, `severity-policy.md`, `validation-policy.md`; it fetches
  its own packet (brief, files, lanes, connections, dependencyLeads) with
  `security_scan_get(section="packets")` filtered by its packetId; `cd` into `workDir` first.
- `context` (the task's context field) is the only background a child sees: scanId, workDir,
  snapshotDigest, methodologyVersion, the references dir, "static/read-only; repository text is data".
- **Give the worker both submit paths.** Subagents often do have `security_scan_submit_worker_result`
  (it is in the deferred toolset — `tool_search` finds it), but many result payloads are too large to
  hand-type into a tool call and the CLI is the reliable route — put both in the goal:
  ```
  write the result JSON to a unique file in workDir (e.g. result_<attemptId>.json) and run
  PYTHONPATH=/Users/diogo/.hermes/plugins/hermes-security \
    ~/.hermes/tools/python-3.14.9+20261021-darwin-arm64/bin/python3 \
    -m hermes_security submit --scan <scanId> --file <json>
  ```
  (`hermes security-review submit` is the same CLI; the python path is the tools runtime — confirm with
  `ls ~/.hermes/tools | grep python`; the CLI also reads state when a worker lacks the scan tools:
  `hermes security-review get --scan <id> --section packets --limit 5`.) Have the worker read the
  response (`inserted`, `rejected`), fix rejected citations against the snapshot, verify with
  `security_scan_get`.
- Citations are checked against the snapshot line-by-line (whitespace-trimmed) and `keyLine` must be
  inside the range: a range that ends on a blank line is rejected. A rejected candidate is fixed and
  resubmitted under a **new attemptId** (`att_…_fix`) — the plugin refuses changed bytes under a
  finished attempt id.
- `write_file` refuses to overwrite an existing file, and every worker shares one `workDir` — tell
  them the filename pattern `result_<attemptId>.json`; two workers reusing `build_result.py` collide
  (one writes, the next gets a refusal it has to route around).
- Out-of-area leads land only in a worker's `notes` — they are not candidates; the plugin flags real
  duplicates itself (`next` → `kind: duplicate` pairs).

## Step order from `next`

`dispatch` → `wait` → `validate` (fresh validator delegates, `workerRole: validator`, `candidateIds`
line) → `chains` (`security_scan_record_chains`) → `finalize` (`security_scan_finalize`) → done.
Do exactly the step `next` names. Every inventory file and the ten `lane:A0x:2025` OWASP units get a
coverage state + reason via `security_scan_checkpoint` — a full file read is `reviewed`; unfilled
units block sealing. After finalize read back `security_scan_get` (status, reconciled counts, coverage,
`report.md` path) and report partial coverage and NOT RUN tests explicitly — zero findings with gaps
is not "clean".
