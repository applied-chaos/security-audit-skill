---
name: security-audit-theme
description: Create or update a white-label theme for the security-audit simple summary (SIMPLE-SUMMARY.html) from a brand source such as a design system, CSS, logo, fonts or a branded page. Use when a project or client needs the audit summary in its own branding, or to restyle the report.
---

# Security audit theme

A theme is one directory that the simple-summary generator reads instead of the default Applied Entropy identity. It replaces the identity completely: name, colours, fonts, marks and credit. The generator, the validator and the default theme live in the security-audit skill:

- `SA=<security-audit skill dir>/report` (beside this skill: `../security-audit/report`)
- Template: `$SA/themes/applied-entropy/theme.json`. Its key set is the contract.
- Validator: `node $SA/validate-theme.cjs <theme-dir>`
- Preview data: `$SA/sample-run/`, a synthetic run with every section filled.

## Steps

1. **Gather the brand source.** Read what the user points at: a DESIGN.md or style guide, CSS custom properties, a branded HTML report or template, logo SVGs, font files. Note each value's source. Ask once, together, only for what the source lacks: a small square mark for dark backgrounds, a horizontal logo for print, the credit line, and whether the fonts may be embedded. Done when every token group below has a sourced value or a stated derivation.
2. **Create the theme directory.** Default location: `<workspace>/.security-audit/theme/`, which the audit picks up on its own. Copy the template `theme.json` there and keep every key.
3. **Map the tokens** using the reference below. Take colours from the brand. Derive what the brand lacks (a dark mode, status tints) from its neutrals and accents, and record each derivation for the user.
4. **Add fonts.** Copy `.woff2` files into `fonts/` only when the licence allows embedding (OFL, or a self-hosting licence the user confirms). Otherwise remove `file`, `family` and `weight` and keep a `fallback` stack. Never fetch fonts at runtime: the report must work offline.
5. **Add marks.** `marks.rail` is a small square SVG legible on `tokens.rail.bg`, shown beside the credit. `marks.lockup` is the horizontal logo for the printed running head, on white. Use the brand's own files unchanged. Plain SVG only, with no scripts, event handlers or external references. Omit a mark the brand does not have.
6. **Validate.** Run `node $SA/validate-theme.cjs <theme-dir>` until it prints `theme OK`. Fix a contrast error by adjusting the token toward the brand's darker or lighter shade, never by weakening the check. Report warnings to the user.
7. **Preview.** Render the sample run with the theme into a scratch directory, open it, and print it:
   ```sh
   node $SA/simple-summary.cjs --run $SA/sample-run --theme <theme-dir> --out <scratch-dir> --date "<today>"
   ```
   Check light mode, dark mode, a phone width, and a print-to-PDF (headless Chrome `--print-to-pdf` where available). Done when the user has seen the screen and print versions and confirmed them, or named changes, which go back to step 3.
8. **Hand over.** Tell the user the theme path and how it is used:
   - A full audit uses `.security-audit/theme/` in the session's working directory or the target automatically, or the workflow's `theme` argument.
   - An existing run re-renders with `node $SA/simple-summary.cjs --run <run-dir> --theme <theme-dir>`.

## Token reference

| Key | Meaning |
|---|---|
| `name` | Brand name: the page's author metadata, and the printed running head when there is no `marks.lockup`. |
| `credit`, `credit_url` | Line pinned to the bottom of the sidebar, beside `marks.rail`. Set `credit` to null to show none. The URL must be https. |
| `accent_bar` | Thin bar under the sidebar title: one colour or a CSS gradient. |
| `display_weight` | Display weight on light and dark grounds, `{light, dark}`. Lighter on dark grounds for optical balance. |
| `fonts.display/text/mono` | Titles, body text, and IDs and commands. `file` is a `.woff2` path inside the theme. |
| `tokens.rail.*` | The sidebar, dark in both modes: `bg`, `fg`, `muted`, `line`, `active` (current-section fill), `active-line` (its outline and focus ring). |
| `tokens.light.*`, `tokens.dark.*` | Page colours per system mode: `bg`, `surface` (entry panels), `sunken` (inline code), `fg`, `muted`, `line`, `line-strong`, `link`, `focus` (focus ring), `action` and `on-action` (text selection and the skip link), `code-bg` and `code-fg` (the dark code slab), `code-head` and `code-muted` (the slab's light label strip, and its text and Copy button), `diff-add` and `diff-del` (added and removed line tints on the slab, under `code-fg`), `fix` and `fix-bg` (the "How to fix it" box's edge, heading and tint; also the diff `+N` count), `critical-edge` (the Critical card edge and "Why fix it first" bar, distinct from `high`). |
| `critical/high/medium/low/info` with `-bg` | Severity pill text and tint per mode; `high` is also the diff `-N` count. The sidebar's pills use the `dark` set (the `light` set on a masthead page or with `layout.dark: false`). Severity is always written as a word, so colour is never the only signal. |
| `layout` (optional) | Opt-in page chrome; omit for the default sidebar page. `chrome`: `rail` or `masthead` (a top bar with `marks.masthead`, the title above a light contents column). `masthead_label`: text at the bar's right. `section_numbers`: numbered section headings with a `link` underline. `table_heads`: `plain` or `caps` (uppercase on `sunken`). `badges`: `pill` or `square`. `dark`: false makes the page light-only, and `tokens.dark` is then not required. |
| `tokens.masthead.bg/fg` | The masthead bar and its label. Required with `chrome: masthead`, which replaces `tokens.rail`. |
| `marks.masthead` | The logo for the masthead bar, in its own colours (often the brand's reversed logo). It also heads the printed first page, so `marks.lockup` is then unused. |
| `css` (optional) | A `.css` file in the theme, appended after the generated styles, for type scale and finish. No `@import` and no `url()` except `data:`. Re-colour and re-size only; don't move or hide card parts. |

Contrast the validator enforces (WCAG 2.2 AA): text 4.5:1 on every ground it sits on in both modes and the sidebar, and focus rings 3:1.
