// ui/server.ts — the cairn dashboard (Bun, zero deps).
// Usage: bun ui/server.ts      env: WORKFLOW_ROOT=~/projects  WORKFLOW_PORT=4321
import { serve } from "bun";
import { readdirSync, existsSync, readFileSync, writeFileSync, mkdirSync, statSync, openSync } from "node:fs";
import { join } from "node:path";
import { spawn } from "node:child_process";

const ROOT = process.env.WORKFLOW_ROOT ?? join(process.env.HOME ?? "", "projects");
const PORT = Number(process.env.WORKFLOW_PORT ?? 4321);
const HERE = import.meta.dir;

type Gates = Record<string, string>;
type State = {
  cycle: number;
  slug: string;
  gap: string;
  evidence: string;
  step: number;
  branch: string;
  gates: Gates;
  updated: string;
};

const EMPTY: State = {
  cycle: 1,
  slug: "",
  gap: "",
  evidence: "",
  step: 0,
  branch: "",
  gates: { typecheck: "", lint: "", test: "", build: "" },
  updated: "",
};

type Run = { pid: number; started: string; log: string };
const runs = new Map<string, Run>();

function alive(pid: number): boolean {
  try { process.kill(pid, 0); return true; } catch { return false; }
}

function runOf(repo: string): Run | null {
  const r = runs.get(repo);
  if (!r) return null;
  if (!alive(r.pid)) { runs.delete(repo); return null; }
  return r;
}

function repos(): string[] {
  try {
    return readdirSync(ROOT)
      .filter((n) => {
        if (n.startsWith(".")) return false;
        const p = join(ROOT, n);
        try {
          return statSync(p).isDirectory() && existsSync(join(p, ".git"));
        } catch {
          return false;
        }
      })
      .sort();
  } catch {
    return [];
  }
}

const stateFile = (repo: string) => join(ROOT, repo, "docs", "workflow.json");

function readState(repo: string): State | null {
  const f = stateFile(repo);
  if (!existsSync(f)) return null;
  try {
    return { ...EMPTY, ...JSON.parse(readFileSync(f, "utf8")) };
  } catch {
    return null;
  }
}

function ledger(repo: string): string {
  const f = join(ROOT, repo, "docs", "upgrades.md");
  return existsSync(f) ? readFileSync(f, "utf8") : "";
}

function prds(repo: string): string[] {
  const d = join(ROOT, repo, "docs", "prd");
  if (!existsSync(d)) return [];
  return readdirSync(d)
    .filter((n) => n.endsWith(".md"))
    .sort()
    .reverse();
}

function writeState(repo: string, patch: Partial<State>): State {
  const cur = readState(repo) ?? EMPTY;
  const next: State = {
    ...cur,
    ...patch,
    gates: { ...(cur.gates ?? {}), ...((patch.gates as Gates) ?? {}) },
    updated: new Date().toISOString(),
  };
  const dir = join(ROOT, repo, "docs");
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(stateFile(repo), JSON.stringify(next, null, 2) + "\n");
  return next;
}

serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);

    if (url.pathname === "/") {
      return new Response(Bun.file(join(HERE, "index.html")), {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
    if (url.pathname === "/api/repos") {
      return Response.json(repos().map((r) => ({ name: r, state: readState(r) })));
    }
    if (url.pathname === "/api/repo") {
      const repo = url.searchParams.get("repo") ?? "";
      if (!repos().includes(repo)) return new Response("unknown repo", { status: 404 });
      return Response.json({
        repo,
        state: readState(repo),
        ledger: ledger(repo),
        prds: prds(repo),
        run: runOf(repo),
      });
    }
    if (url.pathname === "/api/run" && req.method === "POST") {
      const body = (await req.json()) as { repo?: string; prompt?: string };
      const repo = body.repo ?? "";
      const prompt = (body.prompt ?? "").trim();
      if (!repos().includes(repo)) return new Response("unknown repo", { status: 404 });
      if (!prompt) return Response.json({ ok: false, error: "no prompt" }, { status: 400 });
      const cur = runOf(repo);
      if (cur) return Response.json({ ok: false, error: "already running", run: cur }, { status: 409 });
      const log = `/tmp/cairn-run-${repo}.log`;
      const fd = openSync(log, "w");
      const raw = (process.env.CAIRN_AGENT_CMD ?? "").trim();
      if (!raw) return Response.json({ ok: false, error: "set CAIRN_AGENT_CMD" }, { status: 400 });
      const agent = raw.split(/\s+/);
      const child = spawn(agent[0], [...agent.slice(1), `use cairn — ${repo}: ${prompt}`], {
        cwd: join(ROOT, repo),
        detached: true,
        stdio: ["ignore", fd, fd],
      });
      child.unref();
      const run: Run = { pid: child.pid ?? 0, started: new Date().toISOString(), log };
      runs.set(repo, run);
      return Response.json({ ok: true, run });
    }
    if (url.pathname === "/api/log") {
      const repo = url.searchParams.get("repo") ?? "";
      if (!repos().includes(repo)) return new Response("unknown repo", { status: 404 });
      const f = `/tmp/cairn-run-${repo}.log`;
      return Response.json({ log: existsSync(f) ? readFileSync(f, "utf8").slice(-4000) : "" });
    }
    if (url.pathname === "/api/state" && req.method === "POST") {
      const body = (await req.json()) as { repo?: string; patch?: Partial<State> };
      const repo = body.repo ?? "";
      if (!repos().includes(repo)) return new Response("unknown repo", { status: 404 });
      const allowed: (keyof State)[] = ["cycle", "slug", "gap", "evidence", "step", "branch", "gates"];
      const patch: Partial<State> = {};
      for (const k of allowed) {
        if (body.patch && k in body.patch) (patch as Record<string, unknown>)[k] = body.patch[k];
      }
      return Response.json({ ok: true, state: writeState(repo, patch) });
    }
    return new Response("not found", { status: 404 });
  },
});

console.log(`workflow dashboard → http://localhost:${PORT}   (root: ${ROOT})`);
