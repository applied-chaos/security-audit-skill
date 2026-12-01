#!/usr/bin/env node
'use strict';
// Measures Claude Code per-agent startup context before a full audit and flags disallowed MCP servers.

const fs = require('fs');
const path = require('path');
const os = require('os');

const ALLOWED_MCP = /^jcodemunch/i;
// Built-in servers that survive --strict-mcp-config; not removable by config, so not flagged.
const BUILTIN_MCP = /^easel$/;
const AGENTS_BY_PROFILE = { quick: 20, standard: 70, deep: 120 };
const HEAD_BYTES = 8 * 1024 * 1024;
const FULL_READ_MAX = 40 * 1024 * 1024;
const SAMPLE = 30;
const SAMPLE_DAYS = 14;

function parseArgs(argv) {
  const o = { profile: 'standard', agents: null, warnAt: 40000, json: false, writeMcpConfig: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') o.json = true;
    else if (a === '--write-mcp-config') o.writeMcpConfig = true;
    else if (a === '--profile') o.profile = argv[++i];
    else if (a === '--agents') o.agents = Number(argv[++i]);
    else if (a === '--warn-at') o.warnAt = Number(argv[++i]);
    else if (a === '-h' || a === '--help') {
      process.stdout.write('usage: preflight.cjs [--profile quick|standard|deep] [--agents N] [--warn-at TOKENS] [--json] [--write-mcp-config]\n');
      process.exit(0);
    } else throw new Error(`unknown argument: ${a}`);
  }
  if (!AGENTS_BY_PROFILE[o.profile]) throw new Error(`unknown profile: ${o.profile}`);
  return o;
}

function readHead(file, max) {
  const fd = fs.openSync(file, 'r');
  try {
    const size = Math.min(fs.fstatSync(fd).size, max);
    const buf = Buffer.alloc(size);
    fs.readSync(fd, buf, 0, size, 0);
    return buf.toString('utf8');
  } finally {
    fs.closeSync(fd);
  }
}

function usageTotal(u) {
  return (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
}

// Startup attachments by type (bytes), MCP servers seen in deferred tool names, first-turn input tokens.
function profileTranscript(file) {
  const text = readHead(file, HEAD_BYTES);
  const out = { file, attachments: {}, servers: new Set(), firstTurnTokens: null };
  for (const line of text.split('\n')) {
    let m;
    try { m = JSON.parse(line); } catch { continue; }
    if (m.type === 'attachment' && m.attachment && typeof m.attachment.type === 'string') {
      const t = m.attachment.type;
      out.attachments[t] = (out.attachments[t] || 0) + line.length;
      if (t === 'deferred_tools_delta') {
        for (const s of line.matchAll(/mcp__([A-Za-z0-9_-]+?)__/g)) out.servers.add(s[1]);
      }
    }
    const u = m.type === 'assistant' && m.message && m.message.usage;
    if (u) { out.firstTurnTokens = usageTotal(u); break; }
  }
  return out;
}

function assistantTurns(file) {
  if (fs.statSync(file).size > FULL_READ_MAX) return null;
  const ids = new Set();
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.includes('"assistant"')) continue;
    try {
      const m = JSON.parse(line);
      if (m.type === 'assistant' && m.message && m.message.id) ids.add(m.message.id);
    } catch { /* partial line */ }
  }
  return ids.size;
}

function quantile(xs, q) {
  const v = xs.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  return v[Math.min(v.length - 1, Math.floor(q * v.length))];
}

function listFiles(dir, re) {
  try { return fs.readdirSync(dir).filter((f) => re.test(f)).map((f) => path.join(dir, f)); } catch { return []; }
}

function findSessionTranscript(projects) {
  const sid = process.env.CLAUDE_CODE_SESSION_ID;
  if (sid) {
    for (const d of listFiles(projects, /.*/)) {
      const f = path.join(d, `${sid}.jsonl`);
      if (fs.existsSync(f)) return { file: f, sessionDir: path.join(d, sid) };
    }
  }
  const enc = path.join(projects, process.cwd().replace(/[^A-Za-z0-9]/g, '-'));
  const newest = listFiles(enc, /\.jsonl$/).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
  return newest ? { file: newest, sessionDir: newest.replace(/\.jsonl$/, '') } : null;
}

// Forks inherit the parent's whole context, so they do not show a fresh agent's startup cost.
function isFork(jsonl) {
  try { return Boolean(JSON.parse(fs.readFileSync(jsonl.replace(/\.jsonl$/, '.meta.json'), 'utf8')).isFork); } catch { return false; }
}

function sampleSubagents(projects, sessionDir) {
  const own = sessionDir ? listFiles(path.join(sessionDir, 'subagents'), /^agent-.*\.jsonl$/).filter((f) => !isFork(f)) : [];
  if (own.length >= 3) return { files: own.slice(0, SAMPLE), source: 'this session' };
  const cutoff = Date.now() - SAMPLE_DAYS * 86400e3;
  const all = [];
  for (const p of listFiles(projects, /.*/)) {
    for (const s of listFiles(p, /.*/)) {
      for (const f of listFiles(path.join(s, 'subagents'), /^agent-.*\.jsonl$/)) {
        const t = fs.statSync(f).mtimeMs;
        if (t >= cutoff && !isFork(f)) all.push([t, f]);
      }
    }
  }
  return { files: all.sort((a, b) => b[0] - a[0]).slice(0, SAMPLE).map((x) => x[1]), source: 'recent sessions' };
}

function findJcodemunchConfig(home) {
  let cfg;
  try { cfg = JSON.parse(fs.readFileSync(path.join(home, '.claude.json'), 'utf8')); } catch { return null; }
  const scopes = [cfg.mcpServers || {}];
  const proj = (cfg.projects || {})[process.cwd()];
  if (proj && proj.mcpServers) scopes.push(proj.mcpServers);
  for (const p of Object.values(cfg.projects || {})) if (p && p.mcpServers) scopes.push(p.mcpServers);
  for (const s of scopes) {
    const key = Object.keys(s).find((k) => ALLOWED_MCP.test(k));
    if (key) return { name: key, config: s[key] };
  }
  return null;
}

const kTok = (n) => (n == null ? 'n/a' : `${Math.round(n / 1000)}k`);
const kB = (n) => (n == null ? 'n/a' : `${Math.round(n / 1024)}KB`);

function main() {
  const o = parseArgs(process.argv.slice(2));
  const home = os.homedir();
  const projects = path.join(home, '.claude', 'projects');
  const session = findSessionTranscript(projects);
  const main = session ? profileTranscript(session.file) : null;

  const sample = sampleSubagents(projects, session && session.sessionDir);
  const subFiles = sample.files;
  const subs = subFiles.map(profileTranscript).filter((s) => s.firstTurnTokens != null);
  const subTurns = subFiles.map(assistantTurns);
  const attachMedian = (t) => quantile(subs.map((s) => s.attachments[t] || 0), 0.5);

  const servers = [...(main ? main.servers : [])].sort();
  const disallowed = servers.filter((s) => !ALLOWED_MCP.test(s) && !BUILTIN_MCP.test(s));
  const connectors = disallowed.filter((s) => s.startsWith('claude_ai_'));

  const baselineP10 = quantile(subs.map((s) => s.firstTurnTokens), 0.1);
  const baselineMedian = quantile(subs.map((s) => s.firstTurnTokens), 0.5);
  const baseline = baselineP10 != null ? baselineP10 : main && main.firstTurnTokens;
  const turns = quantile(subTurns, 0.5) || 30;
  const agents = o.agents || AGENTS_BY_PROFILE[o.profile];
  const repeated = baseline != null ? baseline * agents * turns : null;

  const reasons = [];
  if (disallowed.length) reasons.push(`${disallowed.length} MCP server(s) other than jcodemunch are loaded`);
  // Other sessions may have run with different MCP/plugin setups, so only this session's agents gate the verdict.
  if (baseline != null && baseline > o.warnAt && sample.source === 'this session') reasons.push(`per-agent startup context ~${kTok(baseline)} exceeds ${kTok(o.warnAt)}`);

  const jcm = findJcodemunchConfig(home);
  const mcpFile = path.join(home, '.claude', 'security-audit-mcp.json');
  let wroteMcpConfig = false;
  if (o.writeMcpConfig) {
    const body = { mcpServers: jcm ? { [jcm.name]: jcm.config } : {} };
    fs.writeFileSync(mcpFile, `${JSON.stringify(body, null, 2)}\n`, { mode: 0o600 });
    fs.chmodSync(mcpFile, 0o600);
    wroteMcpConfig = true;
  }
  const leanCommand = `ENABLE_CLAUDEAI_MCP_SERVERS=false claude --strict-mcp-config --mcp-config ${mcpFile}`;

  const result = {
    verdict: reasons.length ? 'warn' : 'ok',
    reasons,
    session_transcript: session && session.file,
    main_first_turn_tokens: main && main.firstTurnTokens,
    main_startup_bytes: main && main.attachments,
    subagent_sample_size: subs.length,
    subagent_sample_source: sample.source,
    subagent_first_turn_tokens: { p10: baselineP10, median: baselineMedian },
    subagent_startup_bytes_median: {
      skill_listing: attachMedian('skill_listing'),
      instructions: attachMedian('instructions'),
      deferred_tools: attachMedian('deferred_tools_delta'),
      agent_listing: attachMedian('agent_listing_delta'),
    },
    subagent_turns_median: turns,
    mcp_servers: servers,
    disallowed_mcp_servers: disallowed,
    claude_ai_connectors: connectors.length,
    estimate: { profile: o.profile, agents, repeated_startup_tokens: repeated },
    jcodemunch_config_found: Boolean(jcm),
    lean_mcp_config: mcpFile,
    lean_mcp_config_written: wroteMcpConfig,
    lean_command: leanCommand,
  };

  if (o.json) {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    return;
  }
  const sb = result.subagent_startup_bytes_median;
  const lines = [
    `preflight: ${result.verdict.toUpperCase()}${reasons.length ? ` - ${reasons.join('; ')}` : ''}`,
    `per-agent startup: ~${kTok(baseline)} tokens (p10 of ${subs.length} subagents from ${sample.source}; median ${kTok(baselineMedian)}); main session ${kTok(result.main_first_turn_tokens)}`,
    `  biggest pieces (median bytes): skills ${kB(sb.skill_listing)}, instructions ${kB(sb.instructions)}, MCP tool names ${kB(sb.deferred_tools)}`,
    `MCP servers: ${servers.length} (${disallowed.length} disallowed, ${connectors.length} claude.ai connectors)${disallowed.length ? `: ${disallowed.slice(0, 8).join(', ')}${disallowed.length > 8 ? ', ...' : ''}` : ''}`,
    `estimate (${o.profile}, ~${agents} agents x ~${turns} turns): ~${repeated == null ? 'n/a' : `${(repeated / 1e6).toFixed(0)}M`} tokens of repeated startup context`,
  ];
  if (result.verdict === 'warn') {
    lines.push(`lean restart: ${leanCommand}`);
    lines.push('  skills listing stays (largest remaining piece); disabling unused plugins/skills shrinks it further');
    lines.push(jcm ? `  (keeps only MCP server "${jcm.name}"; ${wroteMcpConfig ? 'config written' : 'write it with --write-mcp-config'})` : '  (no jcodemunch config found; lean config would load no MCP servers)');
  }
  process.stdout.write(`${lines.join('\n')}\n`);
}

try {
  main();
} catch (e) {
  process.stderr.write(`preflight: ${e.message}\n`);
  process.exit(2);
}
