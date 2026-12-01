#!/usr/bin/env node
'use strict'
// Usage: node validate-theme.cjs <theme-dir>
const fs = require('fs')
const path = require('path')

const DEFAULT = path.join(__dirname, 'themes', 'applied-entropy', 'theme.json')
const SEVS = ['critical', 'high', 'medium', 'low', 'info']

function lum(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex)
  if (!m) return null
  const c = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
function ratio(a, b) {
  const [x, y] = [lum(a), lum(b)]
  if (x === null || y === null) return null
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

function validate(dir) {
  const errors = []
  const warnings = []
  const file = path.join(dir, 'theme.json')
  if (!fs.existsSync(file)) return { errors: [`${file} not found`], warnings }
  let t
  try { t = JSON.parse(fs.readFileSync(file, 'utf8')) } catch (e) { return { errors: [`theme.json: ${e.message}`], warnings } }
  const ref = JSON.parse(fs.readFileSync(DEFAULT, 'utf8'))

  if (!t.name) errors.push('name is required')
  if (!t.accent_bar) errors.push('accent_bar is required (a CSS colour or gradient)')
  if (t.credit_url && !/^https:\/\//.test(t.credit_url)) errors.push('credit_url must be an https URL')

  for (const [k, f] of Object.entries(ref.fonts)) {
    const g = (t.fonts || {})[k]
    if (!g || !g.fallback) { errors.push(`fonts.${k} needs at least a fallback stack`); continue }
    if (g.file) {
      if (!/\.woff2$/.test(g.file)) errors.push(`fonts.${k}.file must be .woff2`)
      if (!fs.existsSync(path.join(dir, g.file))) errors.push(`fonts.${k}.file ${g.file} not found`)
      if (!g.family || !g.weight) errors.push(`fonts.${k} with a file needs family and weight`)
    }
    void f
  }
  for (const [k, f] of Object.entries(t.marks || {})) {
    if (f && !fs.existsSync(path.join(dir, f))) errors.push(`marks.${k} ${f} not found`)
    else if (f && /<script|\son\w+=/i.test(fs.readFileSync(path.join(dir, f), 'utf8'))) errors.push(`marks.${k} ${f} contains script or event handlers`)
  }
  const L = t.layout || {}
  const masthead = L.chrome === 'masthead'
  const dark = L.dark !== false
  for (const [k, ok] of [['chrome', ['rail', 'masthead']], ['table_heads', ['plain', 'caps']], ['badges', ['pill', 'square']]]) {
    if (L[k] !== undefined && !ok.includes(L[k])) errors.push(`layout.${k} must be one of ${ok.join(', ')}`)
  }
  for (const k of ['section_numbers', 'dark']) if (L[k] !== undefined && typeof L[k] !== 'boolean') errors.push(`layout.${k} must be true or false`)
  if (t.css) {
    const f = path.join(dir, t.css)
    if (!/\.css$/.test(t.css) || !fs.existsSync(f)) errors.push(`css ${t.css} must be a .css file inside the theme`)
    else {
      const c = fs.readFileSync(f, 'utf8')
      if (/@import|<\/style|javascript:|expression\(/i.test(c)) errors.push(`css ${t.css} must not use @import, </style, javascript: or expression()`)
      if (/url\(\s*['"]?(?!data:)/i.test(c)) errors.push(`css ${t.css} may only use data: URLs, so the report works offline`)
    }
  }
  if (t.credit && !(t.marks || {}).rail) warnings.push('credit has no marks.rail, so it shows as text only')
  if (masthead && !(t.marks || {}).masthead) warnings.push('layout.chrome is masthead but there is no marks.masthead, so the masthead shows the name as text')
  if (!masthead && !(t.marks || {}).lockup) warnings.push('no marks.lockup, so the printed running head has no logo')

  const groups = Object.keys(ref.tokens).filter((g) => !(g === 'rail' && masthead) && !(g === 'dark' && !dark))
  if (masthead) {
    for (const k of ['bg', 'fg']) {
      const v = ((t.tokens || {}).masthead || {})[k]
      if (!v) errors.push(`tokens.masthead.${k} is required when layout.chrome is masthead`)
      else if (lum(v) === null) errors.push(`tokens.masthead.${k} must be a 6-digit hex colour, got ${v}`)
    }
  }
  for (const group of groups) {
    for (const key of Object.keys(ref.tokens[group])) {
      const v = ((t.tokens || {})[group] || {})[key]
      if (!v) errors.push(`tokens.${group}.${key} is missing`)
      else if (lum(v) === null) errors.push(`tokens.${group}.${key} must be a 6-digit hex colour, got ${v}`)
    }
  }
  if (errors.length) return { errors, warnings }

  const T = t.tokens
  const need = (fg, bg, min, label) => {
    const r = ratio(fg, bg)
    if (r < min) errors.push(`contrast ${label}: ${fg} on ${bg} is ${r.toFixed(2)}:1, needs ${min}:1`)
  }
  for (const mode of dark ? ['light', 'dark'] : ['light']) {
    const m = T[mode]
    for (const bg of ['bg', 'surface']) {
      need(m.fg, m[bg], 4.5, `${mode} fg/${bg}`)
      need(m.muted, m[bg], 4.5, `${mode} muted/${bg}`)
      need(m.link, m[bg], 4.5, `${mode} link/${bg}`)
    }
    need(m['on-action'], m.action, 4.5, `${mode} on-action/action`)
    need(m.focus, m.bg, 3, `${mode} focus ring/bg`)
    need(m['code-fg'], m['code-bg'], 4.5, `${mode} code`)
    need(m['code-muted'], m['code-head'], 4.5, `${mode} code label strip and Copy button`)
    need(m['code-fg'], m['diff-add'], 4.5, `${mode} code on diff-add line`)
    need(m['code-fg'], m['diff-del'], 4.5, `${mode} code on diff-del line`)
    need(m.fix, m['code-head'], 4.5, `${mode} diff +count (fix) on code label strip`)
    need(m.high, m['code-head'], 4.5, `${mode} diff -count (high) on code label strip`)
    need(m.fix, m.surface, 4.5, `${mode} fix box edge and heading on surface`)
    need(m.fix, m['fix-bg'], 4.5, `${mode} fix heading/fix-bg`)
    for (const e of ['critical-edge', 'high', 'medium', 'low', 'info']) need(m[e], m.surface, 4.5, `${mode} ${e} as card edge and callout bar`)
    need(m.fg, m['fix-bg'], 4.5, `${mode} fg/fix-bg`)
    need(m.link, m['fix-bg'], 4.5, `${mode} link/fix-bg`)
    for (const s of SEVS) need(m[s], m[`${s}-bg`], 4.5, `${mode} ${s} pill`)
  }
  if (masthead) {
    need(T.masthead.fg, T.masthead.bg, 4.5, 'masthead label')
    need(T.light.link, T.light.sunken, 4.5, 'contents active item (link on sunken)')
  } else {
    const P = dark ? T.dark : T.light
    need(T.rail.fg, T.rail.bg, 4.5, 'rail fg')
    need(T.rail.muted, T.rail.bg, 4.5, 'rail muted')
    need(T.rail.fg, T.rail.active, 4.5, 'rail active item')
    need(T.rail['active-line'], T.rail.bg, 3, 'rail focus ring')
    for (const s of SEVS) need(P[s], P[`${s}-bg`], 4.5, `rail ${s} pill (uses ${dark ? 'dark' : 'light'} tokens)`)
  }
  return { errors, warnings }
}

if (require.main === module) {
  const dir = process.argv[2]
  if (!dir) { process.stderr.write('usage: node validate-theme.cjs <theme-dir>\n'); process.exit(2) }
  const { errors, warnings } = validate(dir)
  for (const w of warnings) process.stdout.write(`warning: ${w}\n`)
  if (errors.length) { for (const e of errors) process.stderr.write(`error: ${e}\n`); process.exit(1) }
  process.stdout.write(`theme OK: ${dir}\n`)
}
module.exports = { validate, ratio }
