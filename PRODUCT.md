# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Generated static output: a Node script in the skill turns a run's `findings.json`, coverage ledger and run metadata into one self-contained HTML file (fonts, mark and CSS inlined) plus a matching Markdown file. No build tooling or runtime dependencies.

## Users

People who receive the result of a security audit and must act on it, often without a security background:
- **Developers** who own the affected code and need to know what is wrong, how to prove it, and how to fix it.
- **Architects** who judge systemic causes and priority across services.
- **Managers and owners** who decide what gets fixed first and need severity and counts at a glance.

The full Markdown reports (`REPORT.md`, `FINDINGS-DETAIL.md`, `NEEDS-VALIDATION.md`) stay the detailed record for security reviewers. The simple summary is the document the wider team reads.

## Product Purpose

security-audit is a coding-agent skill (a fork of cloudflare/security-audit-skill) that runs a structured, source-first audit with isolated agents and produces verified findings. The simple summary makes those findings understood: what is wrong, the worst realistic outcome, how to prove it safely, and how to fix it. Success means readers rate severity correctly and fix the right things first.

## Positioning

Every statement in the summary derives from verified `findings.json` records and the coverage ledger. It adds no findings, claims or severities, and it says plainly what the run did not cover.

## Operating Context

- Read on screen in a browser (light or dark, following the viewer's system) and printed or saved to PDF as a document to circulate.
- Sent as a single file attachment; must work offline.
- Produced per run in the run's output directory next to the Markdown reports. Prior example: a client's hand-built simple summaries (`reports/<project>-simple-summary.html`), kept outside this repo.

## Capabilities and Constraints

- Content model: overview with findings by severity, software in scope, findings index, must-fix-first findings, other findings (plain description, worst case, how to prove, how to fix, read more), needs-validation items, hardening and dismissed leads, method and limits.
- Worst-case lines stay realistic: they keep the finding's real preconditions.
- Proofs are harmless commands against a non-production `$HOST`; no secrets or personal data are ever copied into the summary.
- Themeable: the default theme is Applied Entropy, fully branded. A project can supply its own theme (tokens, logo, footer, name) to white-label the output, for example a client's own brand.
- Every output is HTML plus Markdown with the same content.

## Brand Commitments

- Default identity: **Applied Entropy** (Jessica Smith's studio label, mintopia). Source of truth: `/Users/jessica.smith/Projects/Personal/branding` (DESIGN.md, `css/applied-entropy.css`, `assets/`, Red Hat fonts).
- White-label themes replace the default identity completely; no Applied Entropy mark or credit appears under a client theme.

## Evidence on Hand

- Real run output: earlier client runs under `~/security-audit-skill/` (findings.json, ledger, Markdown reports). Never copy them into this repo.
- Earlier simple-summary content and writing rules: a client project's `tools/simple-brief.md` and `tools/gen-simple.cjs`, outside this repo.
- No testimonials, metrics or client list. Do not fabricate any.

## Product Principles

1. **Severity understood at a glance.** Counts and the must-fix list come before detail.
2. **Plain words, true claims.** Simplify, never invent or exaggerate.
3. **Safe to act on.** Every proof is harmless and every secret stays out.
4. **One file, any medium.** The same document works on screen, dark or light, and on paper.
5. **The client's brand wins.** The default identity steps aside entirely under a white-label theme.

## Accessibility & Inclusion

WCAG 2.2 AA contrast in both themes and in print; severity never conveyed by colour alone.
