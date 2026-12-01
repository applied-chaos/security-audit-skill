---
name: Security Audit Simple Summary
description: A themeable, self-contained briefing that keeps every finding and its severity in view while you read.
colors:
  rail-bg: "#0B0D17"
  rail-fg: "#F8FAFC"
  rail-muted: "#9CA3AF"
  rail-line: "#1F2937"
  rail-active: "#072530"
  rail-active-line: "#22D3EE"
  bg: "#F8FAFC"
  surface: "#FFFFFF"
  sunken: "#F1F5F9"
  fg: "#0B0D17"
  muted: "#4B5563"
  line: "#E5E7EB"
  line-strong: "#CBD5E1"
  link: "#0E7490"
  focus: "#0891B2"
  action: "#06B6D4"
  on-action: "#0B0D17"
  critical: "#FFFFFF"
  critical-bg: "#B91C1C"
  critical-edge: "#7F1D1D"
  high: "#B91C1C"
  high-bg: "#FEF2F2"
  medium: "#B45309"
  medium-bg: "#FFFBEB"
  low: "#15803D"
  low-bg: "#ECFDF3"
  info: "#0E7490"
  info-bg: "#ECFEFF"
  code-bg: "#0B0D17"
  code-fg: "#E5E7EB"
  code-head: "#F1F5F9"
  code-muted: "#374151"
  diff-add: "#12351F"
  diff-del: "#3F1518"
  fix: "#15803D"
  fix-bg: "#F0FDF4"
  dark-bg: "#0B0D17"
  dark-surface: "#151925"
  dark-sunken: "#080A12"
  dark-fg: "#F8FAFC"
  dark-muted: "#9CA3AF"
  dark-line: "#1F2937"
  dark-line-strong: "#374151"
  dark-link: "#67E8F9"
  dark-focus: "#22D3EE"
  dark-action: "#22D3EE"
  dark-critical: "#0B0D17"
  dark-critical-bg: "#F87171"
  dark-critical-edge: "#FCA5A5"
  dark-high: "#F87171"
  dark-high-bg: "#2A0E0E"
  dark-medium: "#FBBF24"
  dark-medium-bg: "#241A06"
  dark-low: "#4ADE80"
  dark-low-bg: "#0B2016"
  dark-info: "#67E8F9"
  dark-info-bg: "#072530"
  dark-code-bg: "#080A12"
  dark-code-fg: "#E5E7EB"
  dark-code-head: "#2A3242"
  dark-code-muted: "#E5E7EB"
  dark-diff-add: "#0F2C1B"
  dark-diff-del: "#361214"
  dark-fix: "#4ADE80"
  dark-fix-bg: "#0B2016"
typography:
  display:
    fontFamily: "Red Hat Display, system-ui, sans-serif"
    fontSize: "clamp(40px, 6vw, 76px)"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Red Hat Display, system-ui, sans-serif"
    fontSize: "clamp(30px, 4vw, 44px)"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Red Hat Display, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 800
    lineHeight: 1.3
  entry-title:
    fontFamily: "Red Hat Display, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1.3
  rail-title:
    fontFamily: "Red Hat Display, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 740
    lineHeight: 1.05
    letterSpacing: "-0.025em"
  subhead:
    fontFamily: "Red Hat Text, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.4
  lede:
    fontFamily: "Red Hat Text, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Red Hat Text, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.6
    fontFeature: "tnum"
  label:
    fontFamily: "Red Hat Text, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1
  id:
    fontFamily: "Red Hat Text, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
  code-label:
    fontFamily: "Red Hat Text, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.4
  mono:
    fontFamily: "Red Hat Mono, ui-monospace, monospace"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1.6
rounded:
  none: "0"
  code: "6px"
  control: "10px"
  block: "12px"
  pill: "999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  gutter: "40px"
  gutter-mobile: "16px"
  section: "72px"
  section-mobile: "48px"
  entry: "28px 32px 18px (20px under 960px)"
  entry-gap: "32px"
components:
  severity-pill-critical:
    backgroundColor: "{colors.critical-bg}"
    textColor: "{colors.critical}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "5px 10px"
  severity-pill-high:
    backgroundColor: "{colors.high-bg}"
    textColor: "{colors.high}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "5px 10px"
  severity-pill-medium:
    backgroundColor: "{colors.medium-bg}"
    textColor: "{colors.medium}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "5px 10px"
  severity-pill-low:
    backgroundColor: "{colors.low-bg}"
    textColor: "{colors.low}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "5px 10px"
  severity-pill-info:
    backgroundColor: "{colors.info-bg}"
    textColor: "{colors.info}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "5px 10px"
  entry:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.fg}"
    rounded: "{rounded.none}"
    padding: "{spacing.entry}"
  why-callout:
    textColor: "{colors.fg}"
    rounded: "{rounded.none}"
    padding: "12px 16px"
  fix-box:
    backgroundColor: "{colors.fix-bg}"
    textColor: "{colors.fg}"
    rounded: "{rounded.none}"
    padding: "4px 20px 16px"
  rail:
    backgroundColor: "{colors.rail-bg}"
    textColor: "{colors.rail-fg}"
    width: "300px"
    padding: "28px 20px 0"
  rail-link:
    textColor: "{colors.rail-fg}"
    rounded: "{rounded.control}"
    padding: "7px 10px"
  rail-link-active:
    backgroundColor: "{colors.rail-active}"
    textColor: "{colors.rail-fg}"
    rounded: "{rounded.control}"
  code-slab:
    backgroundColor: "{colors.code-bg}"
    textColor: "{colors.code-fg}"
    typography: "{typography.mono}"
    rounded: "{rounded.none}"
    padding: "14px 16px"
  code-slab-label:
    backgroundColor: "{colors.code-head}"
    textColor: "{colors.code-muted}"
    typography: "{typography.code-label}"
    rounded: "{rounded.none}"
    padding: "4px 6px 4px 14px"
  copy-button:
    textColor: "{colors.code-muted}"
    typography: "{typography.code-label}"
    rounded: "{rounded.code}"
    padding: "5px 12px"
    height: "32px"
  alert-partial:
    backgroundColor: "{colors.medium-bg}"
    textColor: "{colors.fg}"
    rounded: "{rounded.block}"
    padding: "16px 24px"
  table-cell:
    textColor: "{colors.fg}"
    padding: "12px 16px (10px 8px under 960px)"
  credit:
    backgroundColor: "{colors.rail-bg}"
    textColor: "{colors.rail-muted}"
    padding: "32px 24px (end band 24px 16px under 960px)"
---

# Design System: Security Audit Simple Summary

## Overview

**Creative North Star: "The Briefing With A Spine"**

The simple summary is one self-contained HTML file (fonts, marks and CSS inlined, `lang="en-GB"`) generated by `skills/security-audit/report/simple-summary.cjs`. A fixed ink rail holds the contents and every finding's severity; a single reading column carries the briefing: target name, meta line, posture paragraph, severity table, then Fix first, Other findings, Needs validation, Hardening, and Method and limits. It refuses the dashboard of metric tiles and the wall of cards. The table states the counts; the rail keeps them in view while you read.

Identity is a theme, not part of the system. Every colour, font, mark, display weight and credit comes from `skills/security-audit/report/themes/<name>/theme.json` plus the files it names. The default theme is Applied Entropy, and its identity rules (mark, wordmark, spectrum, cyan, Red Hat, type scale) live in the brand authority at `/Users/jessica.smith/Projects/Personal/branding/DESIGN.md`; this file does not restate them. It records how the report spends those tokens. A white-label `theme.json` with the same keys replaces the identity completely: no Applied Entropy mark, credit, font or colour survives a swap.

The document works in three media from one source: light screen, dark screen (both following the viewer's system via `prefers-color-scheme`, with no toggle), and A4 print.

**Key Characteristics:**
- Fixed 300px ink rail with live contents and severity pills; one reading column up to 1000px wide.
- Severity is always a worded pill, never colour alone; Critical is a solid danger fill, the others sit on status tints.
- Focus rings use their own `focus` token; cyan `action` is spent only on selection and the skip link.
- Findings are flat, square panels whose 6px left edge carries the severity colour.
- Flat surfaces: tone and 1px lines, no shadows; code is a dark slab under a light label strip.
- Every token is a theme key; the generator hard-codes no identity.
- Print becomes a plain A4 document with a lockup running head and page numbers.

## Colors

Cool neutrals carry the page; status colours carry severity; cyan marks focus and selection. Values above are the Applied Entropy theme; the keys are the contract.

### Primary
- **Focus Cyan** (`focus`, `dark-focus`): every focus ring (3px outline, 3px offset; links add a 4px radius). Inside the rail the ring uses `rail-active-line`.
- **Signal Cyan** (`action`, `dark-action`): text selection and the skip link fill, always with `on-action` Ink text.
- **Deep Cyan** (`link`, `dark-link`): link text, weight 600, 2px underline at 4px offset; hover turns the underline to the text colour.

### Status
- **Critical** (`critical-bg` with `critical` text): a solid danger fill, white on red in light, ink on bright red in dark. The loudest severity is the only filled one.
- **Critical Edge** (`critical-edge`, `dark-critical-edge`): the Critical entry edge and its "Why fix it first" callout bar; deep oxblood in light, pale red in dark, so a Critical card never matches a High one.
- **High / Medium / Low / Info** (each with a `-bg` tint, and `dark-` pairs): status-colour text on a tint. Medium also colours the partial-run alert. Info doubles as the Needs-validation pill. Each severity colour also paints its entry's left edge: `critical-edge` for Critical, `high`/`medium`/`low`, and `info` for Info and Needs-validation leads. The "Why fix it first" callout takes a 4px left bar in the edge colour and tints it into `surface` (`color-mix(in srgb, edge var(--band-mix), surface)`, 10% light, 16% dark).
- **Fix Green** (`fix`, `fix-bg`, and `dark-` pairs): the "How to fix it" box: `fix-bg` ground, a 1px border mixed from `fix` (`color-mix(in srgb, fix 40%, fix-bg)`), a 4px `fix` left edge and the heading in `fix`. `fix` also colours the diff "+N" count, and `high` the "-N" count. In Applied Entropy `fix` matches `low`; it is a separate key so a theme can split them.

### Neutral
- **Rail Ink** (`rail-bg`): the rail in both themes; `rail-fg`, `rail-muted`, `rail-line` for its text, counts, dividers and right edge; `rail-active` with `rail-active-line` marks the section in view.
- **Canvas** (`bg`, `dark-bg`): page background. The dark canvas matches the rail ink, so the rail's 1px `rail-line` right edge separates them.
- **Surface** (`surface`, `dark-surface`): entry panels.
- **Sunken** (`sunken`, `dark-sunken`): inline code and location-chip ground; the print label strip.
- **Ink / Muted** (`fg`, `muted`): body text; meta line, lede, table heads, zero counts, notes.
- **Lines** (`line`, `line-strong`): `line` for section dividers, table rules and inline-code borders; `line-strong` for entry borders and the print running-head rule.
- **Code Slab** (`code-bg`, `code-fg`, `code-head`, `code-muted`): proof and fix code. `code-bg`/`code-fg` are the dark slab in both themes; `code-head` is a light label strip above it (a pale slate in light, a lifted slate in dark) and `code-muted` its dark label text, the Copy button text and, mixed 55% into `code-head`, the Copy border.
- **Diff Lines** (`diff-add`, `diff-del`, and `dark-` pairs): deep green and deep red line grounds inside the dark slab for added and removed lines of a unified-diff fix; hunk headers drop to `code-fg` mixed 72% into `code-bg`.

### Named Rules
**The Spectrum Bar Rule.** The theme's `accent_bar` appears once on screen: a 4px bar with square ends and the canonical stops under "Security audit" at the rail top. It is never behind text and never repeated in the column.

**The Rail Stays Ink Rule.** The rail uses `rail-*` tokens in both themes, and its severity pills always use the theme's dark status pairs, so pills stay legible on ink whatever the page theme.

**The Worded Severity Rule.** A severity colour never appears without its word ("Critical", "High", "Medium", "Low", "Info", "Needs validation").

**The Edge Is The Severity Rule.** The left edge carries the finding's severity colour, full height, and no callout may cover it. Critical uses `critical-edge`, never `high`, so the two never share an edge.

## Typography

**Display Font:** `fonts.display` (Applied Entropy: Red Hat Display, fallback system-ui)
**Body Font:** `fonts.text` (Red Hat Text, fallback system-ui)
**Mono Font:** `fonts.mono` (Red Hat Mono, fallback ui-monospace)

**Character:** Heavy, tight display heads over calm reading text; mono only where the content is code. Fonts embed as base64 WOFF2 so the file works offline. The scale follows the brand's.

### Hierarchy
- **Display** (`display_weight`, clamp 40–76px, 0.95, −0.03em, `overflow-wrap:anywhere`): the page title, which is the target name ("acme-orders") only, with nothing above it. The muted meta line under it reads "Security audit summary · at <ref> · <profile> profile · <date>". The Markdown H1 is the target name too.
- **Headline** (`display_weight`, clamp 30–44px, 1.05, −0.025em, 16px below): section heads.
- **Entry title** (`display_weight`, 22px, 1.3): finding and lead headlines.
- **Title** (`display_weight`, 20px, 1.3): sub-heads in Method and limits.
- **Rail title** (740, 26px, 1.05): "Security audit", sentence case, at the rail top; the target name below it at 740 20px/1.3.
- **Subhead** (Text 700, 15px/1.4, 22px above, 6px below): the fixed entry questions ("What is wrong", "Worst case", "Why fix it first", "Where in the code", "How to prove it", "How to fix it"), with `text-wrap: balance`. Table captions use 600.
- **Code label** (Text 600, 13px/1.4): the slab label strip ("Command · non-production copy only", "Change in <path>") and the Copy button, all in `code-muted`. The warning "non-production copy only" is 700. The diff count ("+3 -1") is mono 600 13px.
- **Lede** (400, 19px, 1.5, `fg`): the posture paragraph, the verdict, so it is not muted.
- **Body** (400, 17px, 1.6, tabular numerals): prose in the reading column (max 1000px). Paragraphs, list items and fact values use `text-wrap: pretty`; display, headline, title and subheads use `text-wrap: balance`.
- **Label** (600, 14px, line-height 1): severity pills, table column heads, fact terms.
- **ID** (Text 600, 15px, `fg`): finding and NV IDs in entry heads; rail ID links at 600 14px.
- **Mono** (500): proof commands and fix code (14px in slabs), inline code (0.9em), file locations (14px chips).

### Named Rules
**The Lighter On Ink Rule.** Display type takes `display_weight.light` (800) on light grounds and `display_weight.dark` (740) on dark ones. The rail is ink in both themes, so its title and target always use 740. Print forces the light weight.

**The Mono Is For Code Rule.** Mono sets commands, inline code and file locations. It never sets headings, labels or finding IDs.

## Layout

Two panes on screen: a fixed rail (`--rail-w` 300px, full height, scrolls on its own, 1px `rail-line` right edge) and `main` offset by it, padded 72px top and 40px sides, holding a reading column capped at 1000px. Sections are separated by a 1px `line` divider and 72px padding above and below; Overview has no top padding or divider and 40px bottom padding, so Fix first and the first entry headline stay in a 1440×900 first viewport. Entries stack at 32px; facts use a two-column `max-content 1fr` grid. A 32px footer closes the column over a 1px line.

On screens 960px and below (`@media screen`, so print never inherits these styles) the rail becomes a static block above the content (20px 16px padding) holding only the title, spectrum bar and contents; the target-and-date block and the rail credit are hidden, and the credit moves to an ink band (`rail-bg`, 24px 16px) after `main`; each findings section ends with a "Back to contents" link that reopens the disclosure; contents collapse into a closed disclosure whose summary reads "Contents · N findings" (count 500 `rail-muted`) with a CSS-drawn chevron that flips when open; `main` padding drops to 40px 16px; sections to 48px; the severity pill joins the head row instead of right-aligning; facts become one column; table cells tighten to 10px 8px. The page never scrolls horizontally. Entry padding drops to 20px; the callouts stay inset. Proof and fix code keep their lines (`white-space:pre`) and scroll horizontally inside the focusable `pre`; the label strip and Copy button stay above. Paths break at slashes.

**The Rail Order Rule.** Rail top to bottom: "Security audit" text, spectrum bar, target and date, contents tree (Overview; Fix first and Other findings expanded to IDs with pills; Needs validation to NV IDs; Hardening when present; Method and limits), then the theme credit pinned to the bottom. No logo at the rail top.

### Print
A4, margins 18mm 16mm 20mm, white `surface` ground, body 10.5pt, display 30pt, headlines 20pt. The rail, skip link, Copy buttons, "Back to contents" links and the end credit band are removed. The light tokens and light display weight are forced. A running head shows the theme's outlined horizontal lockup (`marks.lockup`, 18px high, about 124px wide, above the brand's 120px minimum) with "target · Security audit summary · date" right-aligned over a `line-strong` rule. Page margin boxes carry the title at bottom left and "page / pages" at bottom right in 9pt. Sections lose their dividers; entries drop the surface fill but keep a 1px `line-strong` border and a 4pt severity edge (12pt 14pt 8pt padding); code slabs render light: wrapped 9pt mono on `surface` with a 1px line, under a `sunken` label strip in `muted` (the proof warning and fix path in `fg`); diff lines print on `fix-bg` (added) and `high-bg` (removed), hunks in `muted`; the callouts, diff lines and severity pills force their fills with `print-color-adjust: exact`; headlines, titles, entry heads, slab labels and subheads never end a page; table rows, slabs, the "Why fix it first" callout and the alert never split (the fix box may); fact terms never end a page and Method facts keep two columns; no section forces a page break, Fix first included; links print in text colour, with reference URLs written out after them.

## Elevation & Depth

Flat. No shadows anywhere. Depth is tone (canvas page, surface entries, tinted inset callouts, dark code slabs, ink rail) and 1px lines. The active rail item uses a tinted fill and a cyan 1px border, not a lift.

## Shapes

Square where the content is evidence, rounded where it is a control. Entries, callouts and code slabs are square (0), so the severity edge and the callouts' 4px bars run straight. Controls and inline marks round by role: 4px link focus rings, 6px inline code, location chips and the Copy button, 10px rail links, skip link and Contents summary, 12px the partial-run alert, 999px pills. The spectrum bar is square.

## Components

### Severity pill (signature)
- **Style:** fully rounded (999px), Label type (600 14px/1), 5px 10px padding, 1px transparent border. Critical is a solid danger fill; the others are status text on a tint.
- **Use:** entry heads (right-aligned on wide screens) and rail ID links. "Needs validation" uses the Info pair.

### Finding entry
- **Container:** flat, square `surface` panel (no radius), 1px `line-strong` border, 6px left edge in the severity colour, 28px 32px 18px padding (20px under 960px), 32px between entries.
- **Anatomy, in order:** head row (Text 600 ID as a permalink to the entry, class in muted text, severity pill); headline (Entry title, 22px); then the fixed subheads What is wrong, Worst case; for fix-first entries the "Why fix it first" subhead and callout; Where in the code; How to prove it; the "How to fix it" box; then "Read more" CWE and OWASP links, 28px above, no divider.
- **Callouts:** inset inside the entry padding, never full-bleed, so the severity edge stays clear. "Why fix it first" (fix-first entries only, after Worst case) is a normal subhead followed by a callout: 4px left bar in the edge colour (`critical-edge` on Critical cards), `color-mix(in srgb, edge var(--band-mix), surface)` ground (10% light, 16% dark), 12px 16px padding, 10px below. "How to fix it" is a box 24px below the proof: `fix-bg` ground, 1px border mixed from `fix`, 4px `fix` left edge, 4px 20px 16px padding, heading in `fix` 12px from the top; it holds the fix text and the fix code slabs.
- **Where in the code:** up to three locations as inline mono chips (14px, inline-code style, 6px apart) in one paragraph, no bullets.
- **Fix code:** inside the fix box, each `fix_code` entry from the record's remediation (only the changed lines, at most 40) is a code slab labelled "Change in <path>". None when the record has no code changes. A `fix_code` that is a unified diff (a hunk header, or every line `+`/`-`/space-prefixed with at least one addition) renders per line: added lines on `diff-add`, removed on `diff-del`, hunk headers muted, and a "+N -N" count (`fix` / `high`, labelled for screen readers) right-aligned in the label strip before Copy.
- **Needs-validation lead:** same container with the `info` edge; subheads What may be wrong, What is not yet known, Next step; Where in the code; no callouts; NV-prefixed ID and the Needs validation pill.

### Code slab
- **Style:** a dark slab, no border, no radius: `code-bg`/`code-fg`, mono 14px/1.6, 14px 16px padding, 8px above and 10px below. Lines kept (`white-space:pre`); the focusable `pre` (`role="region"`, named for its slab) scrolls horizontally when too wide. The base `pre` sets only ground, colour and line-height; the slab owns the rest.
- **Label strip:** light `code-head` ground over the dark slab, Code label type in dark `code-muted`, 4px 6px 4px 14px padding, label left ("Command · **non-production copy only**" for a proof, the warning 700; "Change in" plus the path in mono for fix code, both in `code-muted`), diff count and Copy button right. Nothing sits between the "How to prove it" subhead and the slab.
- **Copy button:** transparent, `code-muted` text, Code label type (600 13px), 5px 12px padding, 32px minimum height, 64px minimum width, 1px border of `code-muted` mixed 55% into `code-head`, 6px radius; the border turns full `code-muted` on hover. Hidden until the script runs; reads "Copied" for 1.8s after a click; if the clipboard fails it selects the code and reads "Selected". Each button is named for its slab ("Copy proof for F-001", "Copy F-001 change for <file>") and a polite live region announces the result.
- **Diff:** a unified-diff slab drops the side padding to the lines (each line a full-width 16px-padded row), so added and removed grounds run edge to edge of the slab.
- **Print:** slabs render light (see Print).

### Contents rail
- **Links:** Text 600 15px, 7px 10px padding, 10px radius, transparent 1px border; hover fills `rail-line`. Section counts in `rail-muted`.
- **Nested IDs:** Text 600 14px, `rail-muted`, indented 24px, each with its pill (NV IDs carry Needs validation) and a hidden ", " separator for screen readers; current item turns `rail-fg`.
- **Active:** an IntersectionObserver sets `aria-current` on the section or entry in view; it takes `rail-active` fill and `rail-active-line` border.
- **Credit:** sticky at the rail bottom over a 1px `rail-line` top rule, 32px 24px padding: one link to `credit_url` holding the theme rail mark (20px wide) and the `credit` text, 8px apart, Text 500 14px `rail-muted`, no underline, `rail-fg` on hover. Omitted when the theme has no `credit`.

### Tables
Full-width, collapsed borders, 15px, 12px 16px cells with 1px `line` row rules, first column flush left, numbers right-aligned, zero counts muted, column heads 600 muted, row heads 600; a footer row in 700 over a 2px `fg` rule.
- **Severity table:** caption "Findings by severity"; rows Fix first, Other findings; footer "All findings". The Info column shows only when there are Info findings. A muted 15px note under it states the fix-first rule and the open-lead count.
- **Coverage table:** in Method and limits, under a muted note that says what an area is; columns Area status, Meaning (left-aligned, muted plain-language explanation of each status), Areas; footer "All areas".

### Section intros and facts
Needs validation and Hardening open with one plain sentence saying what the section is and is not (leads are not confirmed findings; hardening items are not findings). Method and limits opens with a facts list (600 terms, `max-content 1fr` grid); the Profile value names its depth in words ("standard (the default depth)").

### Partial-run alert
A grid with 4px gap: the "Partial result" heading in Medium on its own line, then the explanation in `fg`. 1px Medium border on Medium tint, 12px radius, 16px 24px padding, 15px text. Shown only when the run is incomplete.

### Theme contract
`theme.json` keys: `name`, `credit`, `credit_url`, `marks.rail`, `marks.lockup`, `accent_bar`, `fonts.{display,text,mono}` (`family`, `file`, `weight`, `fallback`), `display_weight.{light,dark}`, `tokens.rail`, `tokens.light`, `tokens.dark` (the colour keys above, unprefixed, including `focus`, `critical-edge`, `code-head`, `code-muted`, `fix`, `fix-bg`, `diff-add` and `diff-del` in every mode). `skills/security-audit/report/validate-theme.cjs` checks the keys and WCAG 2.2 AA contrast (4.5:1 text: `code-muted` on `code-head` for the label strip and Copy button; `code-fg` on `diff-add` and on `diff-del`; `fix` and `high` on `code-head` for the diff count; `fix` on `surface` for the fix box edge and heading, and on `fix-bg`; `fg` and `link` on `fix-bg`; `critical-edge`, `high`, `medium`, `low` and `info` on `surface` as card edge; 3:1 focus rings, including the rail ring).

**Theme options (opt-in; the default Applied Entropy theme uses none).** A theme may add a `layout` object, `tokens.masthead`, `marks.masthead` and a `css` file. These are white-label options, not the default design:
- `layout.chrome: "masthead"` swaps the ink rail for a top masthead band (`tokens.masthead.bg`/`fg`, required; 64px minimum, 1248px max, `marks.masthead` at 112px or the theme name as display 700 18px text; `layout.masthead_label`, default "Security audit", in Text 500 13px uppercase) over a 220px sticky contents column on the light page tokens (no `tokens.rail`); the credit moves to the page end in `muted`.
- `layout.section_numbers: true` numbers section heads and top contents items ("01", 700 12px in `link`).
- `layout.table_heads: "caps"` sets table heads 700 12px uppercase in `fg` on `sunken`.
- `layout.badges: "square"` gives severity badges a 4px radius, 700 12px/1.4, 2px 8px, and a border mixed 45% from the status colour.
- `layout.dark: false` makes the report light only; `tokens.dark` is then not required.
- `css` names a `.css` file inside the theme, appended after the generated CSS; no `@import`, no non-`data:` URLs.
The validator adds masthead label contrast and `link` on `sunken` (contents active item) for masthead themes. SVG IDs are prefixed on inline to avoid collisions. Select a theme with `--theme <dir>`.

## Do's and Don'ts

### Do:
- **Do** take every colour, font, weight and mark from the theme's keys; add a key to every theme rather than hard-coding a value.
- **Do** pair every severity colour with its word.
- **Do** keep the rail ink in both themes, its pills on the dark status pairs and its display type at the dark weight.
- **Do** follow the viewer's system for light and dark; force light for print.
- **Do** keep the same content in `SIMPLE-SUMMARY.md` as in the HTML.
- **Do** defer identity rules (mark sizes, wordmark, spectrum, cyan, type scale) to the brand DESIGN.md of the active theme.

### Don't:
- **Don't** put a logo at the rail top; it is "Security audit" text plus the spectrum bar.
- **Don't** let any Applied Entropy mark, credit, font or colour show under a white-label theme.
- **Don't** add metric tiles, KPI cards or a light/dark toggle.
- **Don't** add shadows to surfaces.
- **Don't** round entries, callouts or code slabs, or let a callout cover the severity edge.
- **Don't** use `action` cyan for anything but text selection and the skip link; focus rings use `focus`.
