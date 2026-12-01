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

<!-- impeccable:design-map -->
Name: Security Audit Simple Summary
Colors: primary: rail-active #072530; neutral: rail-bg #0B0D17; status: critical #FFFFFF; primary: rail-active-line #22D3EE; primary: link #0E7490; primary: focus #0891B2; primary: action #06B6D4 (+58 more in the sidecar)
Fonts: Red Hat Display (display, headline, title, entry-title, rail-title); Red Hat Text (subhead, lede, body, label, id, code-label); Red Hat Mono (mono)
Spacing: xs 8px, sm 12px, md 16px, lg 24px, xl 32px, gutter 40px, gutter-mobile 16px, section 72px, section-mobile 48px, entry 28px 32px 18px (20px under 960px), entry-gap 32px
Radius: none 0, code 6px, control 10px, block 12px, pill 999px
North Star: "The Briefing With A Spine"
Rules:
- The Spectrum Bar Rule. The theme's `accent_bar` appears once on screen: a 4px bar with square ends and the canonical stops under "Security audit" at the rail top.
- The Rail Stays Ink Rule. The rail uses `rail-*` tokens in both themes, and its severity pills always use the theme's dark status pairs, so pills stay legible on ink whatever the page theme.
- The Worded Severity Rule. A severity colour never appears without its word ("Critical", "High", "Medium", "Low", "Info", "Needs validation").
- The Edge Is The Severity Rule. The left edge carries the finding's severity colour, full height, and no callout may cover it.
- The Lighter On Ink Rule. Display type takes `display_weight.light` (800) on light grounds and `display_weight.dark` (740) on dark ones.
- The Mono Is For Code Rule. Mono sets commands, inline code and file locations.
- (+1 more)
Don't:
- Don't put a logo at the rail top; it is "Security audit" text plus the spectrum bar.
- Don't let any Applied Entropy mark, credit, font or colour show under a white-label theme.
- Don't add metric tiles, KPI cards or a light/dark toggle.
- Don't add shadows to surfaces.
- Don't round entries, callouts or code slabs, or let a callout cover the severity edge.
- Don't use `action` cyan for anything but text selection and the skip link; focus rings use `focus`.
Map: skills/security-audit/report/simple-summary.cjs
Map: skills/security-audit/report/validate-theme.cjs
Full: .impeccable/design-full.md (read a section when you need its detail)
