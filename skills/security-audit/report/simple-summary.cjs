#!/usr/bin/env node
'use strict'
// Usage: node simple-summary.cjs --run <run-dir> [--summary <file>] [--theme <dir>] [--out <dir>] [--prefix F] [--date "1 Dec 2026"]
const fs = require('fs')
const path = require('path')

const SEVERITIES = ['critical', 'high', 'medium', 'low', 'informational']
const SEV_LABEL = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low', informational: 'Info' }
const OWASP = {
  A01: 'Broken_Access_Control', A02: 'Cryptographic_Failures', A03: 'Injection', A04: 'Insecure_Design',
  A05: 'Security_Misconfiguration', A06: 'Vulnerable_and_Outdated_Components',
  A07: 'Identification_and_Authentication_Failures', A08: 'Software_and_Data_Integrity_Failures',
  A09: 'Security_Logging_and_Monitoring_Failures', A10: 'Server_Side_Request_Forgery_(SSRF)',
}
const LEDGER_STATUSES = ['covered', 'candidate', 'blocked', 'deferred', 'out_of_scope']

function parseArgs(argv) {
  const a = {}
  for (let i = 0; i < argv.length; i += 2) {
    if (!argv[i].startsWith('--')) throw new Error(`unexpected argument ${argv[i]}`)
    a[argv[i].slice(2)] = argv[i + 1]
  }
  if (!a.run) throw new Error('--run <run-dir> is required')
  a.summary = a.summary || path.join(a.run, 'summary.json')
  a.theme = a.theme || path.join(__dirname, 'themes', 'applied-entropy')
  a.out = a.out || a.run
  a.prefix = a.prefix || 'F'
  return a
}

const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const readOptional = (f) => (fs.existsSync(f) ? readJson(f) : null)

function load(a) {
  const records = readJson(path.join(a.run, 'findings.json'))
  const summary = readJson(a.summary)
  const meta = readOptional(path.join(a.run, 'run-metadata.json')) || {}
  const ledgerRaw = readOptional(path.join(a.run, 'coverage-ledger.json')) || []
  const ledger = Array.isArray(ledgerRaw) ? ledgerRaw : ledgerRaw.units || []
  if (meta.source_ref && typeof meta.source_ref === 'object') {
    const s = meta.source_ref
    meta.source_ref = [s.commit, s.branch && `(${s.branch})`].filter(Boolean).join(' ')
  }
  const theme = readJson(path.join(a.theme, 'theme.json'))
  const date = a.date || fs.statSync(path.join(a.run, 'findings.json')).mtime
    .toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  return { records, summary, meta, ledger, theme, date }
}

function buildModel({ records, summary, meta, ledger, date }, prefix) {
  const errors = []
  const byFp = (list, kind) => {
    const m = new Map()
    for (const e of list || []) {
      if (m.has(e.fingerprint)) errors.push(`summary.${kind}: duplicate fingerprint ${e.fingerprint}`)
      m.set(e.fingerprint, e)
    }
    return m
  }
  const sFind = byFp(summary.findings, 'findings')
  const sNv = byFp(summary.needs_validation, 'needs_validation')
  const confirmed = records.filter((r) => r.verdict === 'confirmed')
  const nv = records.filter((r) => r.verdict === 'needs_validation')
  for (const r of confirmed) if (!sFind.has(r.fingerprint)) errors.push(`summary.findings missing ${r.fingerprint}`)
  for (const r of nv) if (!sNv.has(r.fingerprint)) errors.push(`summary.needs_validation missing ${r.fingerprint}`)
  for (const fp of sFind.keys()) if (!confirmed.some((r) => r.fingerprint === fp)) errors.push(`summary.findings has ${fp}, which is not a confirmed record`)
  for (const fp of sNv.keys()) if (!nv.some((r) => r.fingerprint === fp)) errors.push(`summary.needs_validation has ${fp}, which is not a needs_validation record`)
  for (const e of summary.findings || []) {
    const fix = String(e.fix || '').trim()
    if (!/[.!?)`]$/.test(fix)) errors.push(`summary.findings ${e.fingerprint}: fix is empty or cut off`)
    if (/\+\d+ -\d+/.test(fix)) errors.push(`summary.findings ${e.fingerprint}: fix contains a diff stat`)
    for (const c of e.fix_code || []) {
      if (!c || !c.file || !String(c.code || '').trim()) errors.push(`summary.findings ${e.fingerprint}: fix_code entries need file and code`)
      else if (String(c.code).split('\n').length > 40) errors.push(`summary.findings ${e.fingerprint}: fix_code for ${c.file} is over 40 lines; keep only the changed lines`)
    }
  }
  if (errors.length) throw new Error(`summary.json does not match findings.json:\n  ${errors.join('\n  ')}`)

  const findings = confirmed.map((r) => {
    const s = sFind.get(r.fingerprint)
    const severity = r.severity.overall_severity
    const fixFirst = severity === 'critical' || severity === 'high' || (severity === 'medium' && s.needs_no_account === true)
    return { r, s, severity, fixFirst }
  }).sort((x, y) => (y.fixFirst - x.fixFirst) || (SEVERITIES.indexOf(x.severity) - SEVERITIES.indexOf(y.severity)) || x.r.fingerprint.localeCompare(y.r.fingerprint))
  const width = Math.max(3, String(findings.length).length)
  findings.forEach((f, i) => { f.id = `${prefix}-${String(i + 1).padStart(width, '0')}` })
  const leads = nv.map((r) => ({ r, s: sNv.get(r.fingerprint) })).sort((x, y) => x.r.fingerprint.localeCompare(y.r.fingerprint))
  leads.forEach((l, i) => { l.id = `NV-${String(i + 1).padStart(3, '0')}` })

  const count = (list) => Object.fromEntries(SEVERITIES.map((s) => [s, list.filter((f) => f.severity === s).length]))
  const ledgerCounts = Object.fromEntries(LEDGER_STATUSES.map((s) => [s, ledger.filter((u) => u.status === s).length]))
  return {
    meta, date, posture: summary.posture, hardening: summary.hardening || [],
    target: (meta.repo || meta.target || 'target').split('/').pop(),
    fixFirst: findings.filter((f) => f.fixFirst), other: findings.filter((f) => !f.fixFirst), leads,
    counts: { fix: count(findings.filter((f) => f.fixFirst)), other: count(findings.filter((f) => !f.fixFirst)), all: count(findings) },
    ledgerCounts, ledgerTotal: ledger.length,
    deferred: ledger.filter((u) => u.status === 'deferred'),
    complete: meta.run_status === 'complete',
  }
}

// ---------- shared text helpers ----------
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>')
const shortRef = (ref) => (ref || '').replace(/\b([0-9a-f]{12})[0-9a-f]{28}\b/g, '$1')
const sevsShown = (m) => SEVERITIES.filter((s) => s !== 'informational' || m.counts.all.informational > 0)
const locations = (r) => [...new Set((r.trace || []).map((t) => `${t.file}:${t.line}`))].slice(0, 3)
const cweUrl = (n) => `https://cwe.mitre.org/data/definitions/${n}.html`
const owaspUrl = (code) => (OWASP[code] ? `https://owasp.org/Top10/${code}_2021-${OWASP[code]}/` : null)
const scopeText = (p) => ((p || []).filter((x) => x && x !== '.').length ? p.join(', ') : 'The whole repository')
const PROFILE_MEANING = { quick: 'quick (a lighter pass)', standard: 'standard (the default depth)', deep: 'deep (the most thorough pass)' }
const STATUS_MEANING = {
  covered: 'Checked; nothing open.', candidate: 'Checked; raised a possible finding, then verified or ruled out.',
  blocked: 'Partly checked; a missing fact stopped the check.', deferred: 'Not checked in this run.', out_of_scope: 'Outside the scope asked for.',
}
const statusLabel = (s) => s.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
const fixRule = 'Fix first lists every Critical and High finding, plus any Medium finding that an attacker can use without an account.'

function limitsList(m) {
  const out = []
  if (!m.complete) out.push(m.meta.incomplete_reason ? `The run is incomplete. ${m.meta.incomplete_reason}` : 'The run is incomplete.')
  if (m.meta.profile === 'quick') out.push('This was a quick pass. Some areas were not hunted.')
  for (const g of m.meta.recon_gaps || []) out.push(g)
  out.push('No proof was run against a live or production system. Every proof is for a non-production copy with test data.')
  return out
}

// ---------- HTML ----------
function fontFaces(theme, dir) {
  return Object.values(theme.fonts).filter((f) => f.file).map((f) => {
    const data = fs.readFileSync(path.join(dir, f.file)).toString('base64')
    return `@font-face{font-family:"${f.family}";src:url(data:font/woff2;base64,${data}) format("woff2");font-weight:${f.weight};font-display:swap}`
  }).join('\n')
}

function svg(dir, file, idPrefix) {
  let s = fs.readFileSync(path.join(dir, file), 'utf8').replace(/<\?xml[^>]*>/, '')
  const ids = [...s.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])
  for (const id of ids) s = s.split(`"${id}"`).join(`"${idPrefix}${id}"`).split(`#${id})`).join(`#${idPrefix}${id})`).split(`"#${id}"`).join(`"#${idPrefix}${id}"`)
  return s.replace(/<svg\b[^>]*>/, (tag) => tag.replace(/\s(width|height|role|aria-label)="[^"]*"/g, '').replace('<svg', '<svg aria-hidden="true" focusable="false"'))
}

const vars = (o) => Object.entries(o).map(([k, v]) => `--${k}:${v}`).join(';')
const pill = (sev) => `<span class="sev sev-${sev}">${SEV_LABEL[sev]}</span>`

function layoutOf(theme) {
  const l = theme.layout || {}
  return {
    masthead: l.chrome === 'masthead', nums: l.section_numbers === true, caps: l.table_heads === 'caps',
    square: l.badges === 'square', dark: l.dark !== false, label: l.masthead_label || 'Security audit',
  }
}

// Masthead pages put the contents column on the page ground, so it takes the light page tokens.
function railTokens(theme, LY) {
  const L = theme.tokens.light
  return LY.masthead ? { bg: L.bg, fg: L.link, muted: L.muted, line: L.line, active: L.sunken, 'active-line': L.focus } : theme.tokens.rail
}

function css(theme) {
  const T = theme.tokens
  const F = theme.fonts
  const W = theme.display_weight || { light: 800, dark: 740 }
  const LY = layoutOf(theme)
  const R = railTokens(theme, LY)
  const P = LY.masthead || !LY.dark ? T.light : T.dark
  const MH = T.masthead || { bg: T.light.fg, fg: T.light.surface }
  return `
:root{${vars(T.light)};${Object.entries(R).map(([k, v]) => `--rail-${k}:${v}`).join(';')};--mh-bg:${MH.bg};--mh-fg:${MH.fg};
--f-display:"${F.display.family}",${F.display.fallback};--f-text:"${F.text.family}",${F.text.fallback};--f-mono:"${F.mono.family}",${F.mono.fallback};
--w-display:${W.light};--w-display-dark:${W.dark};--band-mix:10%;--rail-w:300px;--bar:${theme.accent_bar};color-scheme:${LY.dark ? 'light dark' : 'light'}}
${LY.dark ? `@media (prefers-color-scheme:dark){:root{${vars(T.dark)};--w-display:${W.dark};--band-mix:16%}}` : ''}
*,*::before,*::after{box-sizing:border-box}
html{scroll-padding-top:24px}
body{margin:0;background:var(--bg);color:var(--fg);font:400 17px/1.6 var(--f-text);-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
::selection{background:var(--action);color:var(--on-action)}
a{color:var(--link);font-weight:600;text-decoration-thickness:2px;text-underline-offset:4px}
a:hover{text-decoration-color:currentColor}
:focus-visible{outline:3px solid var(--focus);outline-offset:3px}
a:focus-visible{border-radius:4px}
.rail :focus-visible{outline-color:var(--rail-active-line)}
code,pre{font-family:var(--f-mono);font-weight:500}
code{font-size:.9em;background:var(--sunken);border:1px solid var(--line);border-radius:6px;padding:.05em .35em;overflow-wrap:anywhere}
main,.col,.entry,section{min-width:0}
h1,h2,h3{font-family:var(--f-display);font-weight:var(--w-display);margin:0;text-wrap:balance}
h4{text-wrap:balance}
h1{font-size:clamp(40px,6vw,76px);line-height:.95;letter-spacing:-.03em;overflow-wrap:anywhere}
h2{font-size:clamp(30px,4vw,44px);line-height:1.05;letter-spacing:-.025em;margin:0 0 16px}
h3{font-size:20px;line-height:1.3}
h4{font:600 15px/1.4 var(--f-text);margin:22px 0 4px}
p{margin:0 0 12px}
p,li,dd{text-wrap:pretty}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.skip{position:absolute;left:-9999px;top:8px;z-index:9;background:var(--action);color:var(--on-action);padding:12px 22px;border-radius:10px;font-weight:700;text-decoration:none}
.skip:focus{left:8px}
.rail{position:fixed;inset:0 auto 0 0;width:var(--rail-w);background:var(--rail-bg);color:var(--rail-fg);overflow-y:auto;padding:28px 20px 0;display:flex;flex-direction:column;scrollbar-width:thin;scrollbar-color:var(--rail-line) transparent;border-right:1px solid var(--rail-line)}
.rail-title{display:block;font:var(--w-display-dark) 26px/1.05 var(--f-display);letter-spacing:-.025em;color:var(--rail-fg);text-decoration:none;padding:0 4px}
.bar{height:4px;background:var(--bar);margin:20px 4px 24px}
.doc{padding:0 4px 20px}
.doc strong{display:block;font:var(--w-display-dark) 20px/1.3 var(--f-display);overflow-wrap:anywhere}
.doc span{font-size:14px;color:var(--rail-muted)}
.toc{margin-bottom:32px}
.toc summary{display:none}
.toc ol{list-style:none;margin:0;padding:0}
.toc a{display:flex;align-items:center;justify-content:space-between;gap:10px;color:var(--rail-fg);text-decoration:none;font:600 15px/1.3 var(--f-text);padding:7px 10px;border:1px solid transparent;border-radius:10px}
.toc a:hover{background:var(--rail-line)}
.toc a[aria-current="true"]{background:var(--rail-active);border-color:var(--rail-active-line)}
.toc .n{color:var(--rail-muted)}
.toc ol ol a{font-size:14px;color:var(--rail-muted);padding:5px 10px 5px 24px}
.toc ol ol a[aria-current="true"]{color:var(--rail-fg)}
.rail .sev{background:var(--rail-sev-bg);color:var(--rail-sev)}
.rail .sev-critical{--rail-sev-bg:${P['critical-bg']};--rail-sev:${P.critical}}
.rail .sev-high{--rail-sev-bg:${P['high-bg']};--rail-sev:${P.high}}
.rail .sev-medium{--rail-sev-bg:${P['medium-bg']};--rail-sev:${P.medium}}
.rail .sev-low{--rail-sev-bg:${P['low-bg']};--rail-sev:${P.low}}
.rail .sev-informational,.rail .sev-lead{--rail-sev-bg:${P['info-bg']};--rail-sev:${P.info}}
.credit{margin:auto -20px 0;position:sticky;bottom:0;background:var(--rail-bg);border-top:1px solid var(--rail-line);padding:32px 24px;font:500 14px/1.4 var(--f-text);color:var(--rail-muted)}
.credit a,.credit span{display:inline-flex;align-items:center;gap:8px;color:var(--rail-muted);font-weight:500;text-decoration:none}
.credit svg{width:20px;height:auto;flex:none}
.credit a:hover{color:var(--rail-fg)}
main{margin-left:var(--rail-w);padding:72px 40px 0}
.col{max-width:1000px}
section{padding:72px 0;border-top:1px solid var(--line)}
#overview{padding-top:0;padding-bottom:40px;border-top:0}
.meta{color:var(--muted);margin:16px 0 0}
.lede{font-size:19px;line-height:1.5;color:var(--fg);margin:32px 0 28px}
.print-head{display:none}
table{border-collapse:collapse;width:100%;margin:8px 0 12px;font-size:15px}
caption{text-align:left;font:600 15px/1.4 var(--f-text);padding-bottom:8px}
th,td{padding:12px 16px;text-align:right;border-bottom:1px solid var(--line)}
th:first-child,td:first-child{text-align:left;padding-left:0}
thead th{font-weight:600;color:var(--muted)}
tbody th{font-weight:600}
tfoot th,tfoot td{font-weight:700;border-top:2px solid var(--fg);border-bottom:0}
td.z{color:var(--muted)}
.note{font-size:15px;color:var(--muted)}
.alert{display:grid;gap:4px;border:1px solid currentColor;color:var(--medium);background:var(--medium-bg);border-radius:12px;padding:16px 24px;margin:0 0 28px;font-size:15px}
.alert>*{margin:0;color:var(--fg)}
.alert strong{color:inherit}
.sev{display:inline-flex;align-items:center;border-radius:999px;font:600 14px/1 var(--f-text);padding:5px 10px;border:1px solid transparent;white-space:nowrap;background:var(--sev-bg);color:var(--sev)}
.sev-critical{--sev-bg:var(--critical-bg);--sev:var(--critical)}
.sev-high{--sev-bg:var(--high-bg);--sev:var(--high)}
.sev-medium{--sev-bg:var(--medium-bg);--sev:var(--medium)}
.sev-low{--sev-bg:var(--low-bg);--sev:var(--low)}
.sev-informational,.sev-lead{--sev-bg:var(--info-bg);--sev:var(--info)}
dl.facts{display:grid;grid-template-columns:max-content 1fr;gap:8px 24px;margin:0 0 12px}
dl.facts dt{font-weight:600}
dl.facts dd{margin:0;overflow-wrap:anywhere}
.entry{--pad:32px;background:var(--surface);border:1px solid var(--line-strong);border-left:6px solid var(--edge);padding:28px var(--pad) 18px;margin:0 0 32px}
.edge-critical{--edge:var(--critical-edge)}.edge-high{--edge:var(--high)}.edge-medium{--edge:var(--medium)}.edge-low{--edge:var(--low)}.edge-informational,.edge-lead{--edge:var(--info)}
.entry h3{font-size:22px;margin:4px 0 4px}
.entry h4{font:700 15px/1.4 var(--f-text);margin:22px 0 6px}
.entry p{margin:0 0 10px}
.why{margin:0 0 10px;padding:12px 16px;border-left:4px solid var(--edge);background:color-mix(in srgb,var(--edge) var(--band-mix),var(--surface))}
.why>p{margin:0}
.fixbox{margin:24px 0 0;padding:4px 20px 16px;background:var(--fix-bg);border:1px solid color-mix(in srgb,var(--fix) 40%,var(--fix-bg));border-left:4px solid var(--fix)}
.fixbox>h4{margin-top:12px;color:var(--fix)}
.fixbox>:last-child{margin-bottom:0}
.entry-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin-bottom:4px;font-size:15px;color:var(--muted)}
.entry-head .id{font-weight:600;color:var(--fg);text-decoration:none}
.entry-head a.id:hover{text-decoration:underline}
.entry-head .sev{margin-left:auto}
pre{max-width:100%;background:var(--code-bg);color:var(--code-fg);line-height:1.6}
.slab{margin:8px 0 10px;background:var(--code-bg)}
.slab-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:4px 6px 4px 14px;background:var(--code-head);color:var(--code-muted);font:600 13px/1.4 var(--f-text)}
.slab-head .warn{font-weight:700}
.slab-head code{background:none;border:0;padding:0;color:inherit;overflow-wrap:anywhere}
.slab pre{margin:0;border:0;border-radius:0;padding:14px 16px;font-size:14px;white-space:pre;overflow-wrap:normal;overflow-x:auto}
.diffstat{margin-left:auto;font:600 13px/1 var(--f-mono);white-space:nowrap}
.diffstat .a{color:var(--fix)}.diffstat .d{color:var(--high)}
.slab pre.diff{padding:14px 0}
.diff code{display:block;width:max-content;min-width:100%}
.diff .ln{display:block;padding:0 16px}
.diff .ln-add{background:var(--diff-add)}.diff .ln-del{background:var(--diff-del)}
.diff .ln-hunk{color:color-mix(in srgb,var(--code-fg) 72%,var(--code-bg))}
.entry strong{font-weight:600}
pre code{background:none;border:0;padding:0;font-size:inherit;color:inherit;border-radius:0}
.copy{flex:none;margin:0;font:600 13px/1.2 var(--f-text);min-height:32px;min-width:64px;padding:5px 12px;background:transparent;color:var(--code-muted);border:1px solid color-mix(in srgb,var(--code-muted) 55%,var(--code-head));border-radius:6px;cursor:pointer}
.copy:hover{border-color:var(--code-muted)}
.slab :focus-visible{outline-color:var(--focus)}
.locs code{display:inline-block;margin:0 6px 6px 0;font-size:14px}
.entry .refs{font-size:15px;margin:28px 0 0}
.refs a{margin-right:14px}
.sub{margin-top:28px}
td.meaning,.coverage thead th:nth-child(2){text-align:left}
td.meaning{color:var(--muted)}
.plain-list{padding-left:1.2em}
.plain-list li{margin-bottom:6px}
footer.end{padding:32px 0;border-top:1px solid var(--line);font-size:14px;color:var(--muted)}
.to-toc,.credit-end{display:none}
@media screen and (max-width:960px){
  .rail{position:static;width:auto;padding:20px 16px 0}
  .rail .credit,.doc{display:none}
  .toc{margin-bottom:20px}
  .credit-end{display:block;background:var(--rail-bg);border-top:1px solid var(--rail-line);padding:24px 16px;font:500 14px/1.4 var(--f-text);color:var(--rail-muted)}
  .credit-end a,.credit-end span{display:inline-flex;align-items:center;gap:8px;color:var(--rail-muted);font-weight:500;text-decoration:none}
  .credit-end svg{width:20px;height:auto;flex:none}
  .to-toc{display:block;margin:8px 0 0;font-size:15px}
  .toc summary{display:flex;align-items:center;gap:6px;list-style:none;cursor:pointer;font:700 15px/1.4 var(--f-text);padding:10px 12px;border:1px solid var(--rail-line);border-radius:10px}
  .toc summary::-webkit-details-marker{display:none}
  .toc summary .n{font-weight:500;color:var(--rail-muted)}
  .toc summary::after{content:"";margin-left:auto;width:8px;height:8px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:translateY(-2px) rotate(45deg)}
  .toc[open] summary::after{transform:translateY(2px) rotate(-135deg)}
  .toc[open] summary{margin-bottom:8px}
  main{margin-left:0;padding:40px 16px 0}
  section{padding:48px 0}
  .entry{--pad:20px;padding:20px var(--pad)}
  .entry-head .sev{margin-left:0}
  dl.facts{grid-template-columns:1fr;gap:2px}
  dl.facts dd{margin-bottom:10px}
  th,td{padding:10px 8px}
}
.masthead{background:var(--mh-bg);color:var(--mh-fg)}
.masthead-in{max-width:1248px;margin:0 auto;padding:0 24px;min-height:64px;display:flex;align-items:center;justify-content:space-between;gap:20px}
.masthead svg{display:block;width:112px;max-width:45%;height:auto}
.masthead strong{font:700 18px/1 var(--f-display)}
.masthead-label{min-width:0;overflow-wrap:anywhere;font:500 13px/1.4 var(--f-text);letter-spacing:.06em;text-transform:uppercase}
.page{max-width:1248px;margin:0 auto;padding:48px 24px 0}
.report-head{padding-bottom:32px;border-bottom:1px solid var(--line)}
.layout{display:grid;grid-template-columns:220px minmax(0,1fr);gap:48px;margin-top:36px;align-items:start}
.chrome-masthead .rail{position:sticky;top:24px;inset:auto;width:auto;max-height:calc(100vh - 48px);padding:0;border:0;background:none}
.chrome-masthead main{margin:0;padding:0}
.chrome-masthead .col{max-width:none}
.chrome-masthead section{padding:0 0 56px;border:0}
.toc-title{display:none}
.chrome-masthead .toc-title{display:block;margin:0 0 12px;font:700 12px/1.4 var(--f-text);letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.chrome-masthead .toc>ol{border-top:1px solid var(--line)}
.chrome-masthead .toc>ol>li{border-bottom:1px solid var(--line);padding:4px 0}
.chrome-masthead .toc a{font:500 14px/1.4 var(--f-text);padding:6px 0;border:0;border-radius:0}
.chrome-masthead .toc a:hover{background:none;text-decoration:underline}
.chrome-masthead .toc a[aria-current="true"]{background:none;font-weight:700}
.chrome-masthead .toc ol ol a{font-size:13px;padding:4px 0 4px 14px}
.chrome-masthead .credit-end{display:block;max-width:1248px;margin:0 auto;padding:24px;font:500 14px/1.4 var(--f-text);color:var(--muted)}
.chrome-masthead .credit-end a,.chrome-masthead .credit-end span{display:inline-flex;align-items:center;gap:8px;color:inherit;font-weight:500}
.chrome-masthead .credit-end svg{width:20px;height:auto}
.nums main{counter-reset:sec}
.nums section{counter-increment:sec}
.nums section>h2{display:flex;align-items:baseline;gap:16px;padding-bottom:12px;margin-bottom:24px;border-bottom:2px solid var(--link)}
.nums section>h2::before{content:counter(sec,decimal-leading-zero);font:700 12px/1 var(--f-text);letter-spacing:0;color:var(--link)}
.nums .toc>ol{counter-reset:toc}
.nums .toc>ol>li>a{justify-content:flex-start}
.nums .toc>ol>li>a::before{counter-increment:toc;content:counter(toc,decimal-leading-zero)}
.nums .toc>ol>li>a .n{margin-left:auto}
.caps thead th{font:700 12px/1.4 var(--f-text);letter-spacing:.03em;text-transform:uppercase;color:var(--fg);background:var(--sunken)}
.caps th:first-child,.caps td:first-child{padding-left:12px}
.square .sev{border-radius:4px;font:700 12px/1.4 var(--f-text);padding:2px 8px;border-color:color-mix(in srgb,var(--sev) 45%,var(--sev-bg))}
.square .rail .sev{border-color:color-mix(in srgb,var(--rail-sev) 45%,var(--rail-sev-bg))}
.square .sev-critical,.square .rail .sev-critical{border-color:var(--critical-bg)}
@media screen and (max-width:960px){
  .masthead-in{padding:0 16px}
  .page{padding:32px 16px 0}
  .layout{grid-template-columns:1fr;gap:24px;margin-top:24px}
  .chrome-masthead .rail{position:static;max-height:none;overflow:visible}
  .chrome-masthead .toc-title{display:none}
  .chrome-masthead .toc>ol{border-top:0}
  .chrome-masthead section{padding:0 0 40px}
}
@media print{
  :root{${vars(T.light)};color-scheme:light}
  @page{size:A4;margin:18mm 16mm 20mm;@bottom-right{content:counter(page) " / " counter(pages);font:9pt "${F.text.family}",${F.text.fallback};color:${T.light.muted}}@bottom-left{content:var(--print-title);font:9pt "${F.text.family}",${F.text.fallback};color:${T.light.muted}}}
  body{font-size:10.5pt;background:${T.light.surface}}
  .rail,.skip,.copy,.to-toc,.credit-end{display:none!important}
  .sev{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .entry-head a.id{color:var(--fg)}
  main{margin:0;padding:0}
  .col{max-width:none}
  .print-head{display:flex;align-items:center;gap:10px;font:700 10pt/1.2 var(--f-text);padding-bottom:10px;margin-bottom:24px;border-bottom:1px solid var(--line-strong)}
  .print-head svg{height:18px;width:auto}
  .print-head span{margin-left:auto;font-weight:400;color:var(--muted)}
  :root{--w-display:${W.light}}
  h1{font-size:30pt}
  section{padding:0;border:0}
  h2{font-size:20pt;margin:28pt 0 10pt;break-after:avoid}
  h3{break-after:avoid}
  .entry{--pad:14pt;border:1px solid var(--line-strong);border-left:4pt solid var(--edge);padding:12pt var(--pad) 8pt;margin:0 0 14pt;background:none;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .slab-head{background:var(--sunken);color:var(--muted);border:1px solid var(--line);border-bottom:0;padding:4pt 10pt}
  .slab-head code,.slab-head .warn{color:var(--fg)}
  .why,.fixbox,.diff .ln{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .diff .ln-add{background:var(--fix-bg)}.diff .ln-del{background:var(--high-bg)}.diff .ln-hunk{color:var(--muted)}
  .slab pre.diff{padding:8px 0}.diff .ln{padding:0 12px}.diff code{width:auto}
  .entry-head{break-after:avoid}
  pre,.slab pre{white-space:pre-wrap;overflow-wrap:anywhere;overflow:visible;font-size:9pt;background:var(--surface);color:var(--fg);border:1px solid var(--line);padding:10px 12px}
  .slab{background:none}
  .slab-head,h4{break-after:avoid}
  .slab{break-inside:avoid}
  .refs a{display:block;margin:2px 0}
  tr,pre,.alert,.why{break-inside:avoid}
  dl.facts dt{break-after:avoid}
  a{color:var(--fg)}
  .refs a[href]::after{content:" (" attr(href) ")";font-size:8.5pt;color:var(--muted)}
  .chrome-masthead .print-head{display:none}
  .masthead,.caps thead th,.square .sev{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .masthead-in{max-width:none;padding:0 12pt;min-height:40pt}
  .page{max-width:none;padding:18pt 0 0}
  .layout{display:block;margin-top:18pt}
  .nums section>h2{margin-top:28pt}
}
@media (prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}}
`
}

function severityTable(m) {
  const sevs = sevsShown(m)
  const row = (label, c, tag) => {
    const total = sevs.reduce((n, s) => n + c[s], 0)
    return `<tr><th scope="row">${label}</th>${sevs.map((s) => `<${tag}${c[s] ? '' : ' class="z"'}>${c[s]}</${tag}>`).join('')}<${tag}>${total}</${tag}></tr>`
  }
  return `<table><caption>Findings by severity</caption>
<thead><tr><th scope="col">Group</th>${sevs.map((s) => `<th scope="col">${SEV_LABEL[s]}</th>`).join('')}<th scope="col">Total</th></tr></thead>
<tbody>${row('Fix first', m.counts.fix, 'td')}${row('Other findings', m.counts.other, 'td')}</tbody>
<tfoot>${row('All findings', m.counts.all, 'td')}</tfoot></table>`
}

const copyBtn = (label) => `<button class="copy" type="button" aria-label="${esc(label)}" hidden>Copy</button>`
// Unified diff: has a hunk header, or every line is +/-/space prefixed with at least one addition.
function diffLines(code) {
  const lines = String(code).split('\n')
  const body = lines.filter((l) => l.trim())
  const hunk = lines.some((l) => l.startsWith('@@ '))
  return hunk || (body.every((l) => /^[+\- ]/.test(l)) && body.some((l) => /^\+(?!\+\+ )/.test(l))) ? lines : null
}

function slab(label, name, copyLabel, code) {
  const d = diffLines(code)
  let body = esc(code)
  let stat = ''
  if (d) {
    const kind = (l) => (/^(@@ |\+\+\+ |--- )/.test(l) ? 'hunk' : l[0] === '+' ? 'add' : l[0] === '-' ? 'del' : '')
    const n = (k) => d.filter((l) => kind(l) === k).length
    body = d.map((l) => `<span class="ln${kind(l) ? ` ln-${kind(l)}` : ''}">${esc(l) || ' '}</span>`).join('')
    stat = `<span class="diffstat" aria-label="${n('add')} lines added, ${n('del')} removed"><span class="a">+${n('add')}</span> <span class="d">-${n('del')}</span></span>`
  }
  return `<div class="slab"><div class="slab-head"><span>${label}</span>${stat}${copyBtn(copyLabel)}</div><pre${d ? ' class="diff"' : ''} tabindex="0" role="region" aria-label="${esc(name)}"><code>${body}</code></pre></div>`
}

function proofHtml(p, id) {
  if (!p) return '<p>No safe proof is available for this finding.</p>'
  if (p.kind === 'check') return `<p>${inline(p.text)}</p>${p.expect ? `<p><strong>Expected.</strong> ${inline(p.expect)}</p>` : ''}`
  return `${slab('Command · <strong class="warn">non-production copy only</strong>', `Proof command for ${id}, non-production copy only`, `Copy proof for ${id}`, p.text)}
${p.expect ? `<p><strong>Expected.</strong> ${inline(p.expect)}</p>` : ''}`
}

function fixCodeHtml(list, id) {
  return (list || []).map((c) => slab(`Change in <code>${esc(c.file)}</code>`, `Code change in ${c.file}`, `Copy ${id} change for ${c.file}`, c.code)).join('\n')
}

const locsHtml = (loc) => (loc.length ? `<h4>Where in the code</h4><p class="locs">${loc.map((l) => `<code>${esc(l).replace(/\//g, '/<wbr>')}</code>`).join(' ')}</p>` : '')

function refsHtml(s) {
  const links = [...(s.cwe || []).map((n) => `<a href="${cweUrl(n)}">CWE-${n}</a>`)]
  const o = owaspUrl(s.owasp)
  if (o) links.push(`<a href="${o}">OWASP ${esc(s.owasp)}:2021</a>`)
  return links.length ? `<p class="refs">Read more: ${links.join(' ')}</p>` : ''
}

function entryHtml(f) {
  const { r, s } = f
  const loc = locations(r)
  return `<article class="entry edge-${f.severity}" id="${f.id}" aria-labelledby="${f.id}-t">
<div class="entry-head"><a class="id" href="#${f.id}" aria-label="Link to ${f.id}">${f.id}</a><span>${esc(s.class)}</span>${pill(f.severity)}</div>
<h3 id="${f.id}-t">${inline(s.headline)}</h3>
<h4>What is wrong</h4><p>${inline(s.plain)}</p>
<h4>Worst case</h4><p>${inline(s.worst_case)}</p>
${f.fixFirst && s.fix_first_reason ? `<h4>Why fix it first</h4><div class="why"><p>${inline(s.fix_first_reason)}</p></div>` : ''}
${locsHtml(loc)}
<h4>How to prove it</h4>${proofHtml(s.proof, f.id)}
<div class="fixbox"><h4>How to fix it</h4><p>${inline(s.fix)}</p>
${fixCodeHtml(s.fix_code, f.id)}</div>
${refsHtml(s)}
</article>`
}

function leadHtml(l) {
  const { r, s } = l
  const loc = locations(r)
  return `<article class="entry edge-lead" id="${l.id}" aria-labelledby="${l.id}-t">
<div class="entry-head"><a class="id" href="#${l.id}" aria-label="Link to ${l.id}">${l.id}</a><span>${esc(s.class)}</span><span class="sev sev-lead">Needs validation</span></div>
<h3 id="${l.id}-t">${inline(s.headline)}</h3>
<h4>What may be wrong</h4><p>${inline(s.plain)}</p>
<h4>What is not yet known</h4><p>${inline(s.missing)}</p>
<h4>Next step</h4><p>${inline(s.next_step)}</p>
${locsHtml(loc)}
</article>`
}

function tocLinks(list, label) {
  return list.map((f) => `<li><a href="#${f.id}">${f.id}${label ? `<span class="sr">, </span>${label(f)}` : ''}</a></li>`).join('')
}

function renderHtml(m, theme, themeDir) {
  const title = `${m.target}: security audit summary`
  const ref = shortRef(m.meta.source_ref)
  const metaLine = ['Security audit summary', ref && `at ${ref}`, m.meta.profile && `${m.meta.profile} profile`, m.date].filter(Boolean).map(inline).join(' · ')
  const nvTotal = m.leads.length
  const toc = `<details class="toc" id="contents" open><summary>Contents <span class="n">· ${m.fixFirst.length + m.other.length} ${m.fixFirst.length + m.other.length === 1 ? 'finding' : 'findings'}</span></summary><ol>
<li><a href="#overview">Overview</a></li>
<li><a href="#fix-first">Fix first <span class="n">${m.fixFirst.length}</span></a>${m.fixFirst.length ? `<ol>${tocLinks(m.fixFirst, (f) => pill(f.severity))}</ol>` : ''}</li>
<li><a href="#other">Other findings <span class="n">${m.other.length}</span></a>${m.other.length ? `<ol>${tocLinks(m.other, (f) => pill(f.severity))}</ol>` : ''}</li>
<li><a href="#needs-validation">Needs validation <span class="n">${nvTotal}</span></a>${nvTotal ? `<ol>${tocLinks(m.leads, () => '<span class="sev sev-lead">Needs validation</span>')}</ol>` : ''}</li>
${m.hardening.length ? '<li><a href="#hardening">Hardening</a></li>' : ''}
<li><a href="#method">Method and limits</a></li>
</ol></details>`
  const creditMark = theme.marks && theme.marks.rail ? svg(themeDir, theme.marks.rail, 'credit-') : ''
  const credit = theme.credit ? `<p class="credit">${theme.credit_url ? `<a href="${esc(theme.credit_url)}">${creditMark}${esc(theme.credit)}</a>` : `<span>${creditMark}${esc(theme.credit)}</span>`}</p>` : ''
  const creditEnd = theme.credit ? `<p class="credit-end">${theme.credit_url ? `<a href="${esc(theme.credit_url)}">${creditMark && svg(themeDir, theme.marks.rail, 'credit-end-')}${esc(theme.credit)}</a>` : `<span>${creditMark && svg(themeDir, theme.marks.rail, 'credit-end-')}${esc(theme.credit)}</span>`}</p>` : ''
  const toToc = '<a class="to-toc" href="#contents">Back to contents</a>'
  const deferred = m.deferred.length
    ? `<h3 class="sub">Not hunted in this run</h3><ul class="plain-list">${m.deferred.map((u) => `<li>${inline(u.surface)}: ${inline(u.attack_class)}</li>`).join('')}</ul>` : ''
  const scope = [
    ['Repository', m.meta.repo || m.target],
    ['Source', m.meta.source_ref || 'not recorded'],
    ['Scope', scopeText(m.meta.scope_paths)],
    ['Profile', PROFILE_MEANING[m.meta.profile] || m.meta.profile || 'not recorded'],
    ['Method', 'Source review with isolated agents. Proofs ran only locally in a sandbox, never against a deployment.'],
  ]
  const LY = layoutOf(theme)
  const marks = theme.marks || {}
  const bodyClass = [LY.masthead && 'chrome-masthead', LY.nums && 'nums', LY.caps && 'caps', LY.square && 'square'].filter(Boolean).join(' ')
  const titleBlock = `<h1 id="${LY.masthead ? 'title' : 'overview-t'}">${esc(m.target)}</h1>\n<p class="meta">${metaLine}</p>`
  const themeCss = theme.css ? fs.readFileSync(path.join(themeDir, theme.css), 'utf8') : ''
  const top = LY.masthead
    ? `<header class="masthead"><div class="masthead-in">${marks.masthead ? svg(themeDir, marks.masthead, 'mh-') : `<strong>${esc(theme.name)}</strong>`}<span class="masthead-label">${esc(LY.label)}</span></div></header>
<div class="page"><div class="report-head">${titleBlock}</div><div class="layout">`
    : ''
  return `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="author" content="${esc(theme.name)}">
<style>${fontFaces(theme, themeDir)}${css(theme).replace('var(--print-title)', JSON.stringify(`${m.target} · Security audit summary`))}${themeCss}</style></head>
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
<a class="skip" href="#main">Skip to content</a>
${top}
<nav class="rail" aria-label="Contents">
${LY.masthead ? '<p class="toc-title">In this report</p>' : `<a class="rail-title" href="#overview">Security audit</a>
<div class="bar"></div>
<div class="doc"><strong>${esc(m.target)}</strong><span>${esc(m.date)}</span></div>`}
${toc}
${LY.masthead ? '' : credit}
</nav>
<main id="main"><div class="col">
<div class="print-head">${marks.lockup ? svg(themeDir, marks.lockup, 'print-') : `<strong>${esc(theme.name)}</strong>`}<span>${esc(m.target)} · Security audit summary · ${esc(m.date)}</span></div>
<section id="overview" aria-labelledby="overview-t">
${LY.masthead ? '<h2 id="overview-t">Overview</h2>' : titleBlock}
<p class="lede">${inline(m.posture)}</p>
${m.complete ? '' : `<div class="alert" role="note"><strong>Partial result</strong><p>This run did not cover everything in scope. See <a href="#method">Method and limits</a>.</p></div>`}
${severityTable(m)}
<p class="note">${fixRule} ${nvTotal ? `${nvTotal} more ${nvTotal === 1 ? 'lead needs' : 'leads need'} validation and ${nvTotal === 1 ? 'has' : 'have'} no severity yet.` : ''}</p>
</section>
<section id="fix-first" aria-labelledby="fix-first-t"><h2 id="fix-first-t">Fix first</h2>
${m.fixFirst.length ? m.fixFirst.map(entryHtml).join('\n') : '<p>No finding meets the fix-first rule.</p>'}${toToc}</section>
<section id="other" aria-labelledby="other-t"><h2 id="other-t">Other findings</h2>
${m.other.length ? m.other.map(entryHtml).join('\n') : '<p>No other confirmed findings.</p>'}${toToc}</section>
<section id="needs-validation" aria-labelledby="nv-t"><h2 id="nv-t">Needs validation</h2>
<p>These leads have real source evidence, but one fact is still missing. They are not confirmed findings and have no severity.</p>
${nvTotal ? m.leads.map(leadHtml).join('\n') : '<p>No open leads.</p>'}${toToc}</section>
${m.hardening.length ? `<section id="hardening" aria-labelledby="hardening-t"><h2 id="hardening-t">Hardening</h2><p>These are not findings. Each change would make a future bug harder to reach or less harmful.</p><ul class="plain-list">${m.hardening.map((h) => `<li>${inline(h)}</li>`).join('')}</ul></section>` : ''}
<section id="method" aria-labelledby="method-t"><h2 id="method-t">Method and limits</h2>
<dl class="facts">${scope.map(([k, v]) => `<dt>${k}</dt><dd>${inline(v)}</dd>`).join('')}</dl>
<h3 class="sub">Coverage</h3>
<p class="note">The audit splits the code into areas: one entry point checked for one kind of attack.</p>
<table class="coverage"><thead><tr><th scope="col">Area status</th><th scope="col">Meaning</th><th scope="col">Areas</th></tr></thead>
<tbody>${LEDGER_STATUSES.map((s) => `<tr><th scope="row">${statusLabel(s)}</th><td class="meaning">${STATUS_MEANING[s]}</td><td${m.ledgerCounts[s] ? '' : ' class="z"'}>${m.ledgerCounts[s]}</td></tr>`).join('')}</tbody>
<tfoot><tr><th scope="row">All areas</th><td></td><td>${m.ledgerTotal}</td></tr></tfoot></table>
<h3 class="sub">Limits</h3><ul class="plain-list">${limitsList(m).map((l) => `<li>${inline(l)}</li>`).join('')}</ul>
${deferred}
</section>
<footer class="end">Generated from <code>findings.json</code> and the coverage ledger. The full detail is in <code>REPORT.md</code>, <code>FINDINGS-DETAIL.md</code> and <code>NEEDS-VALIDATION.md</code>.</footer>
</div></main>
${LY.masthead ? '</div></div>' : ''}
${creditEnd}
<p class="sr" id="copy-status" aria-live="polite"></p>
<script>
if(matchMedia('(max-width:960px)').matches)document.querySelector('.toc').removeAttribute('open');
for(const a of document.querySelectorAll('.to-toc'))a.addEventListener('click',()=>document.querySelector('.toc').setAttribute('open',''));
const st=document.getElementById('copy-status');
for(const b of document.querySelectorAll('.copy')){b.hidden=false;b.addEventListener('click',async()=>{const c=b.closest('.slab').querySelector('code');try{await navigator.clipboard.writeText(c.innerText);b.textContent='Copied';st.textContent='Copied'}catch{const r=document.createRange();r.selectNodeContents(c);getSelection().removeAllRanges();getSelection().addRange(r);b.textContent='Selected';st.textContent='Copy failed. The code is selected; copy it with your keyboard.'}setTimeout(()=>{b.textContent='Copy';st.textContent=''},1800)})}
const links=new Map([...document.querySelectorAll('.toc a')].map(a=>[a.getAttribute('href').slice(1),a]));
const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){for(const a of links.values())a.removeAttribute('aria-current');const a=links.get(e.target.id);if(a)a.setAttribute('aria-current','true')}},{rootMargin:'-20% 0px -70% 0px'});
for(const id of links.keys()){const el=document.getElementById(id);if(el)io.observe(el)}
</script>
</body></html>
`
}

// ---------- Markdown ----------
function renderMd(m, theme) {
  const L = []
  const sevs = sevsShown(m)
  const ref = shortRef(m.meta.source_ref)
  const fence = (t) => { const f = t.includes('```') ? '````' : '```'; return `${f}sh\n${t}\n${f}` }
  const proof = (p) => (!p ? 'No safe proof is available for this finding.'
    : p.kind === 'check' ? `${p.text}${p.expect ? `\n\n**Expected.** ${p.expect}` : ''}`
      : `${fence(p.text)}${p.expect ? `\n\n**Expected.** ${p.expect}` : ''}`)
  const entry = (f) => {
    const { s } = f
    const loc = locations(f.r)
    const refs = [...(s.cwe || []).map((n) => `[CWE-${n}](${cweUrl(n)})`), ...(owaspUrl(s.owasp) ? [`[OWASP ${s.owasp}:2021](${owaspUrl(s.owasp)})`] : [])]
    L.push(`### ${f.id}: ${s.headline}`, '', `**${SEV_LABEL[f.severity]}** · ${s.class}`, '')
    if (f.fixFirst && s.fix_first_reason) L.push(s.fix_first_reason, '')
    L.push('**What is wrong.** ' + s.plain, '', '**Worst case.** ' + s.worst_case, '')
    if (loc.length) L.push('**Where in the code.** ' + loc.map((x) => `\`${x}\``).join(', '), '')
    L.push(s.proof && s.proof.kind !== 'check' ? '**How to prove it** (on a non-production copy only).' : '**How to prove it.**', '', proof(s.proof), '', '**How to fix it.** ' + s.fix, '')
    for (const c of s.fix_code || []) { const f = c.code.includes('```') ? '````' : '```'; L.push(`Change in \`${c.file}\`:`, '', `${f}\n${c.code}\n${f}`, '') }
    if (refs.length) L.push('Read more: ' + refs.join(' · '), '')
  }
  L.push(`# ${m.target}`, '', ['Security audit summary', ref && `at \`${ref}\``, m.meta.profile && `${m.meta.profile} profile`, m.date].filter(Boolean).join(' · '), '', m.posture, '')
  if (!m.complete) L.push('> **Partial result.** This run did not cover everything in scope. See Method and limits.', '')
  L.push(`| Group | ${sevs.map((s) => SEV_LABEL[s]).join(' | ')} | Total |`, `|---|${sevs.map(() => '---:').join('|')}|---:|`)
  for (const [label, c] of [['Fix first', m.counts.fix], ['Other findings', m.counts.other], ['**All findings**', m.counts.all]]) {
    L.push(`| ${label} | ${sevs.map((s) => c[s]).join(' | ')} | ${sevs.reduce((n, s) => n + c[s], 0)} |`)
  }
  L.push('', fixRule + (m.leads.length ? ` ${m.leads.length} more ${m.leads.length === 1 ? 'lead needs' : 'leads need'} validation and have no severity yet.` : ''), '')
  L.push('## Fix first', '')
  if (m.fixFirst.length) m.fixFirst.forEach(entry); else L.push('No finding meets the fix-first rule.', '')
  L.push('## Other findings', '')
  if (m.other.length) m.other.forEach(entry); else L.push('No other confirmed findings.', '')
  L.push('## Needs validation', '', 'These leads have real source evidence, but one fact is still missing. They are not confirmed findings and have no severity.', '')
  for (const l of m.leads) {
    L.push(`### ${l.id}: ${l.s.headline}`, '', l.s.class, '', '**What may be wrong.** ' + l.s.plain, '', '**What is not yet known.** ' + l.s.missing, '', '**Next step.** ' + l.s.next_step, '')
  }
  if (m.hardening.length) L.push('## Hardening', '', 'These are not findings. Each change would make a future bug harder to reach or less harmful.', '', ...m.hardening.map((h) => `- ${h}`), '')
  L.push('## Method and limits', '', `- **Repository:** ${m.meta.repo || m.target}`, `- **Source:** ${m.meta.source_ref || 'not recorded'}`,
    `- **Scope:** ${scopeText(m.meta.scope_paths)}`, `- **Profile:** ${PROFILE_MEANING[m.meta.profile] || m.meta.profile || 'not recorded'}`, '', 'The audit splits the code into areas: one entry point checked for one kind of attack.', '', '| Area status | Meaning | Areas |', '|---|---|---:|', ...LEDGER_STATUSES.map((s) => `| ${statusLabel(s)} | ${STATUS_MEANING[s]} | ${m.ledgerCounts[s]} |`), `| **All areas** | | ${m.ledgerTotal} |`, '')
  L.push(...limitsList(m).map((l) => `- ${l}`), '')
  if (m.deferred.length) L.push('Not hunted in this run:', '', ...m.deferred.map((u) => `- ${u.surface}: ${u.attack_class}`), '')
  if (theme.credit) L.push('---', '', theme.credit, '')
  return L.join('\n')
}

function main() {
  const a = parseArgs(process.argv.slice(2))
  const data = load(a)
  const m = buildModel(data, a.prefix)
  fs.writeFileSync(path.join(a.out, 'SIMPLE-SUMMARY.html'), renderHtml(m, data.theme, a.theme))
  fs.writeFileSync(path.join(a.out, 'SIMPLE-SUMMARY.md'), renderMd(m, data.theme))
  process.stdout.write(`SIMPLE-SUMMARY.html and SIMPLE-SUMMARY.md written to ${a.out}: ${m.fixFirst.length} fix first, ${m.other.length} other, ${m.leads.length} needs validation\n`)
}

if (require.main === module) {
  try { main() } catch (e) { process.stderr.write(`simple-summary: ${e.message}\n`); process.exit(1) }
}
module.exports = { buildModel, renderHtml, renderMd }
