# security-audit

A Claude Code skill that audits a codebase for security vulnerabilities and hands owners evidence-backed findings and a plain-language summary. This repository is a fork of Cloudflare's [security-audit-skill](https://github.com/cloudflare/security-audit-skill), which seeded the harness described in [Build your own vulnerability harness](https://blog.cloudflare.com/build-your-own-vulnerability-harness). The fork has diverged substantially, and this README covers the fork only.

## What it does

A full audit runs six phases:

1. **Reconnaissance**: Map architecture, trust boundaries, input surfaces and prior evidence into `architecture.md` and `coverage-ledger.json`.
2. **Coverage-led hunting**: Isolated hunters work ledger units in waves; coverage critics look for gaps.
3. **Candidate validation**: A fresh verifier tries to disprove every unique candidate.
4. **Structured output**: Records go to `findings.json` as `confirmed`, `needs_validation` or `rejected`, checked against `report-schema.json`.
5. **Independent record verification**: Fresh reviewers check each final record against current source.
6. **Reporting**: `REPORT.md`, `FINDINGS-DETAIL.md`, `NEEDS-VALIDATION.md`, and the simple summary.

A `confirmed` record has a complete source trace and a bounded observed result. `needs_validation` names the exact unresolved fact and carries no severity. Repeated runs against one repo are additive: prior ledgers and findings steer later runs toward gaps and changed source.

## What is different from upstream

- **Clarified modes.** Guidance mode is the default; full audit mode runs only on an explicit request, and an ambiguous request gets one question first.
- **Workflow orchestration on Claude Code.** Full audits run as a Workflow script with dedicated subagents and per-role model tiers, so the parent's context stays small.
- **Preflight and index check.** A script measures startup context and flags non-allowed MCP servers; the target's jcodemunch index is checked for completeness before reconnaissance.
- **Simple summary.** A plain-language `SIMPLE-SUMMARY.html` and `.md` for developers, architects and managers.
- **White-label themes.** The summary can carry a client's branding; a second skill builds themes.
- **Theme validator.** `report/validate-theme.cjs` checks summary themes, including contrast.

## Install

Install with the [Skills CLI](https://skills.sh):

```bash
npx skills add https://github.com/applied-chaos/security-audit-skill \
  --skill security-audit
```

Add `--skill security-audit-theme` to install the theme skill too, and `--global` for a user-level install. Run `npx skills --help` for other options.

On Claude Code, also link the role agents once, then start a new session:

```bash
ln -s <skill-dir>/agents/security-*.md ~/.claude/agents/
```

Requirements:

- Claude Code with the Workflow tool for the orchestrated path. Without it, the phases run directly using the same agents.
- Node.js for the validators, preflight and summary generator (no dependencies).
- An OS-enforced sandbox for any target-controlled build, test or process: no external network, allowlisted environment, resource limits, writes only to scratch. Without one, the lead stays `needs_validation` instead of executing target code.
- Optional: the jcodemunch MCP server. It is the only MCP server the preflight allows.

## Usage

**Guidance mode** (default). Security questions, focused reviews, methodology and triage use only the relevant parts of the skill. No output directory or audit files are created.

```
is this session handling safe against fixation?
review ./src/auth for access-control bugs
```

**Full audit mode.** Triggered by an explicit audit or pen-test request, a full, comprehensive or end-to-end review, or a request for report artifacts. If the request is ambiguous, the skill asks one question first.

```
security audit this codebase
do a full security review, output to ~/audits/my-project
```

Full audit setup resolves the target, repo name, source ref, profile and output directory (default `~/security-audit-skill/<repo-name>/run-<N>`; a directory inside the target only if version control ignores it). Profiles:

| Profile | Shape | Rough agents |
|---|---|---|
| `quick` | One hunter wave and one final critic pass; partial coverage | about 20 |
| `standard` (default) | The workflow as written | 40-110 |
| `deep` | Finer ledger units, critic waves to a clean pass, separate fresh agents for validation and final verification | more |

A scoped run (paths, one subsystem, one companion domain, or a diff between refs) marks everything else `out_of_scope`. Optional `maxAgents` caps the agent budget.

## Audit pipeline

The workflow is `skills/security-audit/workflows/security-audit.js`. The parent runs `preflight.cjs`, checks the index, resolves setup, then calls Workflow. The steward writes each agent's brief and the shared run files; agents write results to their own `agents/<agent-id>/` directory.

| Role | Agent | Model |
|---|---|---|
| Metadata, ledger, briefs, `findings.json`, validators | `security-steward` | sonnet |
| Phase 1 reconnaissance | `security-recon` | sonnet |
| Phase 1 synthesis, ledger seeding | `security-planner` | parent model |
| Phase 2 hunter, ordinary units | `security-hunter` | sonnet |
| Phase 2 hunter, hard units (auth, isolation) | `security-hunter-deep` | opus |
| Phase 2 hunter, deep units (memory safety, signature checks, reassigned, prior-confirmed revalidation, `deep` profile) | `security-hunter-deep` | parent model |
| Coverage critic (post-wave, final-clean) | `security-critic` | opus |
| Phase 3 verifier, re-verifier, merged `quick` verifier | `security-verifier` | parent model |
| Phase 5 record reviewer (`standard`, `deep`) | `security-reviewer` | sonnet |
| Phase 6 report drafts | `security-report-editor` | sonnet |
| Phase 6 plain-language summary | `security-summary-writer` | sonnet |

Run the parent on the strongest model available. Model routing changes cost only. The evidence bar and independence rules stay the same. If a run fails, fix the cause and rerun with `resumeFromRunId`.

**Preflight.** `node skills/security-audit/preflight.cjs --profile <profile>` measures this session's and recent subagents' startup context and lists loaded MCP servers. On a `WARN` verdict the skill asks whether to continue or restart lean (`--write-mcp-config` prints the restart command). Other flags: `--agents`, `--warn-at`, `--json`.

**Index check.** With jcodemunch loaded, the parent rebuilds the target index in full and compares the indexed file count with `git ls-files | wc -l`. A short index stops the run; the cap is `max_folder_files` in `~/.code-index/config.jsonc`.

## Outputs

Written to the output directory:

| File | Content |
|---|---|
| `run-metadata.json` | Run ID, repo, source ref, profile, scope, status |
| `architecture.md`, `coverage-ledger.json` | Recon results and coverage state |
| `findings.json` | All records, validated against `report-schema.json` |
| `REPORT.md`, `FINDINGS-DETAIL.md`, `NEEDS-VALIDATION.md` | Target-neutral reports |
| `summary.json`, `SIMPLE-SUMMARY.html`, `SIMPLE-SUMMARY.md` | Plain-language summary |

**Simple summary.** `report/simple-summary.cjs` renders one self-contained, offline HTML page (light, dark, print, phone width) and a Markdown copy from `findings.json`, `summary.json`, the ledger and run metadata. Critical and High findings, plus any Medium needing no account, go under "Fix first". The generator applies this rule to each record; the summary writer cannot override it. See [examples/simple-summary/](examples/simple-summary/) for a rendered sample of an invented service.

Re-render an existing run:

```bash
node skills/security-audit/report/simple-summary.cjs --run <run-dir> [--theme <dir>] [--out <dir>] [--prefix F] [--date "1 Dec 2026"]
```

## Themes

A theme is a directory (`theme.json`, optional `fonts/`, SVG marks, optional CSS) that replaces the default Applied Entropy identity: name, colours, fonts, marks and credit. The `security-audit-theme` skill builds one from a design system, CSS, logo or branded page, validates it and previews it against `report/sample-run/`.

A full audit picks up `.security-audit/theme/` from the working directory or target automatically, or takes the workflow's `theme` argument. `idPrefix` changes finding IDs (for example `APV-001`). Validate a theme:

```bash
node skills/security-audit/report/validate-theme.cjs <theme-dir>
```

The validator checks keys, files, and WCAG 2.2 AA contrast. `DESIGN.md` and `PRODUCT.md` at the root describe the summary's design and product intent.

## Attack-class companions

`skills/security-audit/` holds phase guidance (`RECONNAISSANCE.md`, `HUNTING.md`, `VALIDATION-AND-REPORTING.md`) and attack-class files selected per target: `ATTACK-CLASSES.md`, `MEMORY-SAFETY-AND-BINARY.md`, `AI-AND-LLM.md`, `WEB-PROTOCOL-AND-AUTH.md`, `CLIENT-SIDE.md`, `SUPPLY-CHAIN-AND-RELEASE.md`, `CLOUD-AND-DEPLOYMENT.md`, `PROTOCOLS-RPC-AND-MESSAGING.md`, `RESOURCE-EXHAUSTION-AND-AVAILABILITY.md`, `DATA-ISOLATION-AND-LIFECYCLE.md` and `DESKTOP-MOBILE-AND-LOCAL-IPC.md`.

## Design principles

- Only confirm established boundary failures; keep a blocked lead as `needs_validation`.
- The agent that checks a finding is never the agent that found it.
- Severity requires impact. Defense-in-depth gaps are reported as hardening notes.
- Source inspection is read-only; target code runs only in a sandbox, with dummy principals and no live probing.
- Multiple runs improve coverage. In upstream's test runs, one run found roughly half of what repeated runs found.

## Development

Validators are zero-dependency Node scripts with `node:test` suites:

```bash
cd skills/security-audit
node --test validate-findings.test.cjs validate-coverage-ledger.test.cjs
node validate-findings.cjs <findings.json>
node validate-coverage-ledger.cjs <coverage-ledger.json>
```

Regenerate the example summary from the repository root:

```bash
node skills/security-audit/report/simple-summary.cjs \
  --run skills/security-audit/report/sample-run \
  --out examples/simple-summary \
  --date "1 December 2026"
```

## License

MIT. See [LICENSE](LICENSE). Upstream is by Cloudflare.
