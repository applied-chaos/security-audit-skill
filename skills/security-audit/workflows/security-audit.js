export const meta = {
  name: 'security-audit',
  description: 'Full security-audit run: recon, coverage-led hunter waves, critics, independent verification, findings.json, reports',
  whenToUse: 'Only from the security-audit skill in full audit mode, after setup and preflight',
  phases: [
    { title: 'Setup', detail: 'run metadata and budget gate', model: 'sonnet' },
    { title: 'Recon', detail: '4 parallel reconnaissance agents', model: 'sonnet' },
    { title: 'Plan', detail: 'architecture.md and seeded coverage ledger' },
    { title: 'Hunt', detail: 'coverage-led hunter waves' },
    { title: 'Critic', detail: 'post-wave and final-clean coverage critics', model: 'opus' },
    { title: 'Validate', detail: 'Phase 3 independent candidate verification' },
    { title: 'Findings', detail: 'Phase 4 findings.json and validators', model: 'sonnet' },
    { title: 'Review', detail: 'Phase 5 final-record review', model: 'sonnet' },
    { title: 'Report', detail: 'Phase 6 reports and final validation', model: 'sonnet' },
  ],
}

// args: { skillDir, target, outputDir, profile, scopePaths?, maxAgents?, maxWaves?, runId, sourceRef?, theme?, idPrefix?, priorLeads? }
const A = args || {}
for (const k of ['skillDir', 'target', 'outputDir', 'profile', 'runId']) {
  if (!A[k]) throw new Error(`missing args.${k}`)
}
const S = A.skillDir, T = A.target, O = A.outputDir, P = A.profile
if (!['quick', 'standard', 'deep'].includes(P)) throw new Error(`bad profile ${P}`)
const QUICK = P === 'quick'
const MAX_AGENTS = A.maxAgents || null
const MAX_WAVES = A.maxWaves || (P === 'deep' ? 10 : 6)
const PER_CANDIDATE = QUICK ? 1 : 2
const MAX_REVERIFY_ROUNDS = 3

const str = { type: 'string' }
const strs = { type: 'array', items: str }
const ASSIGNMENT = {
  type: 'object',
  properties: {
    agent_id: str, brief_path: str, result_path: str, deep: { type: 'boolean' }, hard: { type: 'boolean' },
    coverage_ids: strs, fingerprint: str,
  },
  required: ['agent_id', 'brief_path'],
}
const STEWARD = {
  type: 'object',
  properties: {
    ok: { type: 'boolean' }, error: str, summary: str,
    counts: { type: 'object' },
    assignments: { type: 'array', items: ASSIGNMENT },
    planned: { type: 'integer' }, accepted_work: { type: 'integer' }, candidates: { type: 'integer' },
    assignment_count: { type: 'integer' },
    run_status: str, incomplete_reason: str,
  },
  required: ['ok', 'summary'],
}
const DONE = {
  type: 'object',
  properties: { agent_id: str, result_path: str, wrote_result: { type: 'boolean' }, note: str },
  required: ['agent_id', 'wrote_result'],
}
const CRITIC = {
  type: 'object',
  properties: {
    missing_units: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          surface: str, boundary: str, subsystem: str, attack_class: str, starting_paths: strs,
          selected_companion_blocks: strs,
          excluded_blocks: { type: 'array', items: { type: 'object', properties: { block: str, reason: str }, required: ['block', 'reason'] } },
          reason: str,
        },
        required: ['surface', 'boundary', 'subsystem', 'attack_class', 'starting_paths', 'reason'],
      },
    },
    reassign_ids: strs, resolved_prior_leads: strs, stop: { type: 'boolean' },
  },
  required: ['missing_units', 'reassign_ids', 'resolved_prior_leads', 'stop'],
}
const REVIEW = {
  type: 'object',
  properties: { decision: { type: 'string', enum: ['verified', 'replace'] }, fingerprint: str, reason: str, record: { type: 'object' } },
  required: ['decision', 'fingerprint'],
}

// Audit-role invocations count toward the skill's agent budget; steward and planner act as the parent and do not.
let used = 0
const remaining = () => (MAX_AGENTS ? MAX_AGENTS - used : Infinity)
const counted = (prompt, opts) => { used++; return agent(prompt, opts) }

const CTX = `Skill directory: ${S}\nTarget (read-only): ${T}\nOutput directory: ${O}\nRun id: ${A.runId}\nProfile: ${P}\n`
async function steward(op, body, phaseName) {
  const r = await agent(
    `${CTX}\nOperation: ${op}\n\n${body}\n\nReturn the steward summary object. Set ok=false with an exact error if the operation cannot be completed under the skill rules.`,
    { agentType: 'security-steward', model: 'sonnet', phase: phaseName, label: `steward:${op}`, schema: STEWARD },
  )
  if (!r || !r.ok) throw new Error(`steward ${op} failed: ${r ? r.error : 'agent died'}`)
  log(`${op}: ${r.summary}`)
  return r
}

const briefPrompt = (a) =>
  `Your complete task prompt is the brief at ${a.brief_path}. Read it in full and follow it exactly.` +
  (a.result_path ? ` Write the single result JSON object it requires to ${a.result_path}; that is the only file you may write outside your scratch/. Then return the summary with wrote_result.` : '')

// Omit the key entirely to inherit the parent's model.
const withModel = (opts, model) => (model ? { ...opts, model } : opts)

const HUNTER_CHECK = ' Before you finish, re-read result.json against the schema branches in the brief: every check object must carry the required `artifact` field (null when there is none), and each unit\'s reviewed_paths must equal the union of its check paths. A result that fails either is discarded whole.'

async function runWorkers(assignments, agentTypeOf, modelOf, phaseName, schema, extra = '') {
  return parallel(assignments.map((a) => () =>
    counted(briefPrompt(a) + extra, withModel({
      agentType: agentTypeOf(a), phase: phaseName,
      label: `${phaseName.toLowerCase()}:${a.agent_id}`, schema,
    }, modelOf(a))).then((r) => ({ a, r }))))
}

const outcomes = (rs) => JSON.stringify(rs.filter(Boolean).map(({ a, r }) => ({
  agent_id: a.agent_id, coverage_ids: a.coverage_ids, fingerprint: a.fingerprint,
  result_path: a.result_path, returned: Boolean(r), wrote_result: Boolean(r && r.wrote_result), note: r ? r.note : 'agent died',
})))

// Setup and pre-recon budget gate
phase('Setup')
const minimum = 4 + (QUICK ? 1 : 2) + 1
const init = await steward('init',
  `Perform "Full audit setup" from SKILL.md. Write run-metadata.json with every required field, run_status "in_progress", budget ${MAX_AGENTS ?? 'null'}, scope_paths ${JSON.stringify(A.scopePaths || [])}, source_ref ${JSON.stringify(A.sourceRef || 'resolve from git')}. Find compatible prior runs (sibling run-* directories for this repo) and record their paths. Create ${O}/agents/. If jcodemunch tools are available, index the target once with index_folder and identity_mode "local", so another checkout of the same repository cannot block it, then record the returned repo id in run-metadata.json as index_repo.
${MAX_AGENTS && MAX_AGENTS < minimum ? `The budget (${MAX_AGENTS}) cannot fund the minimum ${minimum} invocations: set run_status "incomplete" with incomplete_reason "budget_cannot_fund_reconnaissance_and_reserves" and launch nothing.` : ''}`,
  'Setup')
if (init.run_status === 'incomplete' || (MAX_AGENTS && MAX_AGENTS < minimum)) return { outputDir: O, run_status: 'incomplete', incomplete_reason: init.incomplete_reason, agents_used: used }

// Phase 1
phase('Recon')
const recon = await parallel(['1a', '1b', '1c', '1d'].map((id) => () =>
  counted(`Read ${S}/RECONNAISSANCE.md and perform exactly the "Agent ${id}" prompt block, with <target> = ${T}. Return only what that block asks for.`,
    { agentType: 'security-recon', model: 'sonnet', phase: 'Recon', label: `recon:${id}` })))
if (recon.some((r) => !r)) log(`recon agents that returned nothing: ${recon.map((r, i) => (r ? null : ['1a', '1b', '1c', '1d'][i])).filter(Boolean).join(', ')}`)

phase('Plan')
const planned = await agent(
  `${CTX}\nPerform the parent's Phase 1 synthesis from RECONNAISSANCE.md: "Prior-run input", "Architecture summary and companion selection", and "Deterministic coverage ledger", plus the prior-run rules under "Coverage and prior runs" in SKILL.md. Write ${O}/architecture.md and seed ${O}/coverage-ledger.json at ${P} granularity${(A.scopePaths || []).length ? ' for the scoped paths, recording the rest out_of_scope' : ''}. Record selected companions and prior-run paths in run-metadata.json. Run the ledger validator until it passes.
A missing recon result is a gap to note in architecture.md, not something to invent.
${(A.priorLeads || []).length ? `Unverified leads from discarded earlier results; seed a planned unit covering each (they are leads, not findings):\n${A.priorLeads.map((l) => `- ${l}`).join('\n')}\n` : ''}
Recon results:
${recon.map((r, i) => `### Agent ${['1a', '1b', '1c', '1d'][i]}\n${r || '(no result)'}`).join('\n\n')}

Return the steward summary object with planned = number of planned units.`,
  { agentType: 'security-planner', phase: 'Plan', label: 'planner', schema: STEWARD })
if (!planned || !planned.ok) throw new Error(`planner failed: ${planned ? planned.error : 'agent died'}`)
log(`plan: ${planned.summary}`)

// Phase 2: waves until a clean critic pass (two for standard/deep)
let wave = 1, candidates = 0, stopReason = null
const hunterType = (a) => (a.deep || a.hard ? 'security-hunter-deep' : 'security-hunter')
const hunterModel = (a) => (a.deep ? undefined : a.hard ? 'opus' : 'sonnet')

async function runCritic(kind, brief) {
  if (!brief || !brief.brief_path) throw new Error(`no ${kind} critic brief returned in wave ${wave}`)
  phase('Critic')
  const c = await counted(briefPrompt(brief),
    { agentType: 'security-critic', model: 'opus', phase: 'Critic', label: `critic:${kind}:w${wave}`, schema: CRITIC })
  return steward(`apply-critic-${kind}`,
    `Apply this ${kind} coverage-critic result (critic ${brief.agent_id}) per "Coverage-critic waves" in HUNTING.md.${QUICK ? ' Quick profile: record accepted discoveries and reassignments as deferred, never planned.' : ''}
${c ? `Critic result: ${JSON.stringify(c)}` : 'The critic died: accept no work, and record the missing critic in run-metadata.json bookkeeping.'}
Record this critic's outcome in run-metadata.json: append {agent_id, kind, wave, missing_units, reassign_ids, stop} (counts for the two lists) to a "critics" array, and set "final_critic" to one sentence stating the most recent critic's result. The critic returns its result to the workflow and writes no result.json. Validate the ledger. Return accepted_work (accepted missing units plus legitimate reassignments) and planned.
${kind === 'post' && !QUICK ? `If accepted_work is 0 and no planned units remain, also write a distinct final-clean critic brief (fresh agent id) and return it as assignments[0].` : ''}`,
    'Critic')
}

while (true) {
  if (wave > MAX_WAVES) { stopReason = 'wave_cap_reached'; break }
  const critics = QUICK ? 1 : 2
  const verifyReserve = Math.max(candidates * PER_CANDIDATE, Math.ceil(0.3 * Math.max(0, remaining() - critics)))
  const maxHunters = MAX_AGENTS ? Math.max(0, remaining() - critics - verifyReserve) : null

  phase('Hunt')
  const asg = await steward(`assign-wave-${wave}`,
    `Perform the Phase 2 assignment steps in HUNTING.md for wave ${wave}: rank planned units, group closely related units in one subsystem (at most 4 per hunter), set them in_progress, give each hunter a canonical id "h${wave}-NN", and create agents/<id>/scratch/ and agents/<id>/artifacts/.
${maxHunters == null ? '' : `At most ${maxHunters} hunters fit the budget; mark every planned unit beyond that deferred with reason "budget_cannot_reserve_critics_and_validation".`}
A unit whose hunter has already failed or returned malformed results twice becomes deferred with reason "hunter_failed_twice".
For each hunter write agents/<id>/brief.md containing the complete "Required hunter prompt" (all 9 parts in order; architecture.md, block maps, ATTACK-CLASSES.md and companion blocks, the core method, promotion procedure, validation rules, and schema branches copied programmatically, verbatim). The brief must say to write the structured hunter result to agents/<id>/result.json, never to scratch.
Set deep=true or hard=true per the hunter routing rules in SKILL.md "Claude Code execution" (never both). Validate the ledger. Save the full assignment list, including each hunter's coverage_ids, to agents/wave-${wave}-assignments.json. Return assignment_count = number of hunters, and return EVERY hunter inline in the assignments array with agent_id, brief_path, result_path, deep, and hard (omit coverage_ids from the return to keep it short). Never return a sample, a first entry, or a pointer to the file in place of the full array: only hunters present in the returned array are launched.`,
    'Hunt')

  let hunterJobs = asg.assignments || []
  if (asg.assignment_count != null && hunterJobs.length < asg.assignment_count) {
    const again = await steward(`list-wave-${wave}`,
      `The assign-wave-${wave} return held ${hunterJobs.length} assignments but assignment_count was ${asg.assignment_count}. Read ${O}/agents/wave-${wave}-assignments.json and return all ${asg.assignment_count} hunters inline in the assignments array with agent_id, brief_path, result_path, deep, and hard only (no coverage_ids), plus assignment_count. Change no file.`,
      'Hunt')
    hunterJobs = again.assignments || []
    if (hunterJobs.length < asg.assignment_count) throw new Error(`wave ${wave}: steward returned ${hunterJobs.length} of ${asg.assignment_count} assignments`)
    asg.assignments = hunterJobs
  }
  if (maxHunters != null && hunterJobs.length > maxHunters) {
    log(`steward assigned ${hunterJobs.length} hunters but budget allows ${maxHunters}; extra assignments not launched`)
    hunterJobs = hunterJobs.slice(0, maxHunters)
  }
  const hunts = hunterJobs.length ? await runWorkers(hunterJobs, hunterType, hunterModel, 'Hunt', DONE, HUNTER_CHECK) : []
  if (hunts.length) log(`wave ${wave}: ${hunts.length} hunters (${hunterJobs.filter((a) => a.deep).length} deep, ${hunterJobs.filter((a) => a.hard && !a.deep).length} hard), ${hunts.filter((h) => !h || !h.r).length} died`)

  const applied = await steward(`apply-wave-${wave}`,
    `Perform "Parent consolidation and ledger update" from HUNTING.md for these hunter outcomes. Each hunter's coverage_ids are in agents/wave-${wave}-assignments.json. Read each result.json; discard a missing, malformed, or prose-wrapped result without repairing it and return its units to planned. Create stable units for accepted "uncovered" entries. Consolidate candidates by fingerprint and root cause into ${O}/candidates.json (parent bookkeeping). Validate the ledger.
Then write a post-wave coverage-critic brief at agents/c${wave}-post/brief.md per "Coverage-critic waves" (point to architecture.md and coverage-ledger.json by path; inline the current candidate fingerprints and states and the prior-ledger gap summary; include the exact critic JSON contract). Return it as assignments[0], with candidates = unique candidate count and planned.
Hunter outcomes: ${outcomes(hunts)}${hunterJobs.length < (asg.assignments || []).length ? `\nNot launched for budget (return their units to deferred with reason "budget_cannot_reserve_critics_and_validation"): ${JSON.stringify((asg.assignments || []).slice(hunterJobs.length).map((a) => a.agent_id))}` : ''}`,
    'Hunt')
  candidates = applied.candidates || 0

  const post = await runCritic('post', applied.assignments[0])
  if (QUICK) break
  if (post.accepted_work === 0 && post.planned === 0) {
    if (!post.assignments || !post.assignments[0]) throw new Error(`clean post-wave critic in wave ${wave} but no final-clean critic brief`)
    const fin = await runCritic('final', post.assignments[0])
    if (fin.accepted_work === 0 && fin.planned === 0) break
  }
  if (MAX_AGENTS && remaining() < 2 + candidates * PER_CANDIDATE) { stopReason = 'critic_budget_exhausted'; break }
  wave++
}
if (stopReason) {
  log(`hunting stopped early: ${stopReason}`)
  await steward('early-stop',
    `Hunting stopped with reason "${stopReason}". Mark every planned or in_progress unit deferred with that reason, set run_status "incomplete" with incomplete_reason "${stopReason}" in run-metadata.json, and validate the ledger.`,
    'Hunt')
}

// Phase 3
phase('Validate')
let vb = await steward('verifier-briefs',
  `Perform the opening consolidation of Phase 3 in VALIDATION-AND-REPORTING.md over ${O}/candidates.json and carried prior confirmations. For each unique proposed confirmed or needs_validation candidate, in fingerprint order, create a fresh verifier id "v-NN" (never a hunter of that candidate) with scratch/ and artifacts/, and write agents/<id>/brief.md with exactly what that section says a verifier receives, including the "Candidate-verifier prompt" and promotion procedure copied verbatim.${QUICK ? ' Quick profile: the brief also carries every Phase 5 record check, and the verifier returns the final schema-shaped record.' : ''} The brief must say to write the single decision object to agents/<id>/result.json. Return assignments with agent_id, brief_path, result_path, fingerprint.`,
  'Validate')
// The steward's inline return can be truncated; the on-disk briefs are authoritative.
const vl = await steward('list-verifiers',
  `Change no file. List every verifier created by the verifier-briefs operation: read ${O}/agents/verifier-assignments.json if it exists, otherwise enumerate ${O}/agents/v-*/brief.md and take each fingerprint from its brief. Return EVERY verifier inline in the assignments array with agent_id, brief_path, result_path (agents/<id>/result.json, absolute) and fingerprint, plus assignment_count. Never return a sample or a pointer to the file. If neither exists because there were no candidates to verify, that is not an error: return ok=true with an empty assignments array and assignment_count 0.`,
  'Validate')
if ((vl.assignments || []).length < (vl.assignment_count || 0)) throw new Error(`steward listed ${(vl.assignments || []).length} of ${vl.assignment_count} verifiers`)
if ((vl.assignments || []).length > (vb.assignments || []).length) vb = vl
let verifierJobs = vb.assignments || []
if (MAX_AGENTS && verifierJobs.length > remaining()) {
  const skipped = verifierJobs.slice(Math.max(0, remaining()))
  verifierJobs = verifierJobs.slice(0, Math.max(0, remaining()))
  log(`validation budget exhausted: ${skipped.length} candidates left unvalidated`)
  await steward('validation-budget',
    `These candidates cannot be validated within budget: ${JSON.stringify(skipped.map((a) => a.fingerprint))}. Apply the "validation_budget_exhausted" rule from SKILL.md "Cost budget": keep them as unresolved candidate units and set run_status "incomplete".`,
    'Validate')
}
let verified = await runWorkers(verifierJobs, () => 'security-verifier', () => undefined, 'Validate', DONE)

// Phase 4, with one fresh-verifier retry for malformed results
phase('Findings')
let fx = await steward('findings',
  `Merge Phase 3 verifier outcomes per VALIDATION-AND-REPORTING.md, then perform Phase 4: write ${O}/findings.json sorted by fingerprint, record decisions in every linked ledger unit, and run both validators until they pass. For a missing or malformed verifier result, write a brief for a fresh verifier (new id) and return it in assignments instead of a record.${QUICK ? '' : ' Return no Phase 5 work yet.'}
Verifier outcomes: ${outcomes(verified)}`,
  'Findings')
if (fx.assignments && fx.assignments.length) {
  const retry = MAX_AGENTS ? fx.assignments.slice(0, Math.max(0, remaining())) : fx.assignments
  verified = await runWorkers(retry, () => 'security-verifier', () => undefined, 'Validate', DONE)
  fx = await steward('findings-retry',
    `Merge these retried verifier outcomes into findings.json and the ledger as in the findings operation. A candidate still without a valid result stays an unresolved ledger candidate: set run_status "incomplete" with incomplete_reason "validation_budget_exhausted" or "verifier_result_malformed". Do not retry again. Run both validators until they pass. Retry outcomes: ${outcomes(verified)}${retry.length < fx.assignments.length ? `; not retried for budget: ${JSON.stringify(fx.assignments.slice(retry.length).map((a) => a.fingerprint))}` : ''}`,
    'Findings')
}

// Phase 5
if (!QUICK) {
  phase('Review')
  const rb = await steward('reviewer-briefs',
    `For each final confirmed and needs_validation record in findings.json, create a fresh reviewer id "r-NN" and write agents/<id>/brief.md with the record, the Phase 5 checks from VALIDATION-AND-REPORTING.md, and the exact verified/replace return contract. Return assignments with agent_id, brief_path, fingerprint.`,
    'Review')
  const rl = await steward('list-reviewers',
    `Change no file. Enumerate ${O}/agents/r-*/brief.md created by the reviewer-briefs operation and take each fingerprint from its brief. Return EVERY reviewer inline in the assignments array with agent_id, brief_path and fingerprint, plus assignment_count. Never return a sample or a pointer to a file. If there are none because findings.json has no confirmed or needs_validation record, return ok=true with an empty assignments array and assignment_count 0.`,
    'Review')
  if ((rl.assignments || []).length < (rl.assignment_count || 0)) throw new Error(`steward listed ${(rl.assignments || []).length} of ${rl.assignment_count} reviewers`)
  if ((rl.assignments || []).length > (rb.assignments || []).length) rb.assignments = rl.assignments
  const reviewJobs = MAX_AGENTS ? (rb.assignments || []).slice(0, Math.max(0, remaining())) : (rb.assignments || [])
  if (reviewJobs.length < (rb.assignments || []).length) log(`review budget exhausted: ${(rb.assignments || []).length - reviewJobs.length} records unreviewed`)
  const reviews = await runWorkers(reviewJobs, () => 'security-reviewer', () => 'sonnet', 'Review', REVIEW)
  let round = 0
  let ap = await steward('apply-reviews',
    `Apply these Phase 5 reviewer results per VALIDATION-AND-REPORTING.md. Discard a missing or malformed result without repairing it. Apply non-material corrections directly. For each material replacement, write a brief for a new independent re-verifier (id "rv${round}-NN", never anyone who hunted, validated, or reviewed that fingerprint) and return it in assignments. A record whose review is missing from the reviewer results below stays unreviewed: set run_status "incomplete". Reviewers return their decision to the workflow and write no result.json, so judge from the results below, never from files. Record "record_reviews" in run-metadata.json as {reviewed, verified, replaced, missing} counts. Run both validators.
${reviewJobs.length < (rb.assignments || []).length ? `Not reviewed for budget: ${JSON.stringify((rb.assignments || []).slice(reviewJobs.length).map((a) => a.fingerprint))}.` : ''}
Reviewer results: ${JSON.stringify(reviews.filter(Boolean).map(({ a, r }) => ({ agent_id: a.agent_id, fingerprint: a.fingerprint, result: r })))}`,
    'Review')
  while (ap.assignments && ap.assignments.length) {
    round++
    const jobs = MAX_AGENTS ? ap.assignments.slice(0, Math.max(0, remaining())) : ap.assignments
    const last = round >= MAX_REVERIFY_ROUNDS || jobs.length < ap.assignments.length
    const rv = await runWorkers(jobs, () => 'security-verifier', () => undefined, 'Review', DONE)
    ap = await steward(`apply-reverify-${round}`,
      `Apply these re-verifier results (each result.json holds "verified" or a replacement) per Phase 5. A material replacement needs another fresh re-verifier brief (id "rv${round}-NN").${last ? ' This is the last allowed round: remove any record still disputed from findings.json, keep its ledger unit as an unresolved candidate, set run_status "incomplete" with an exact incomplete_reason, and return no assignments.' : ''} Run both validators.
${jobs.length < ap.assignments.length ? `Not re-verified for budget: ${JSON.stringify(ap.assignments.slice(jobs.length).map((a) => a.fingerprint))}.` : ''}
Outcomes: ${outcomes(rv)}`,
      'Review')
    if (last) break
  }
}

// Phase 6
phase('Report')
const rp = await steward('report-brief',
  `Create report editor id "report" with scratch/, and write agents/report/brief.md with the Phase 6 section of VALIDATION-AND-REPORTING.md verbatim, the paths of findings.json, coverage-ledger.json, and run-metadata.json, any incomplete-run reasons, the coverage critic outcomes ("critics", "final_critic") and record review counts ("record_reviews") from run-metadata.json (critics and reviewers write no result.json, so the brief must not point the editor at one), and the instruction to return the full REPORT.md, FINDINGS-DETAIL.md, and NEEDS-VALIDATION.md drafts as structured output without writing any file. Return it as assignments[0].`,
  'Report')
// Claude Code refuses subagent Writes of report files, so drafts come back as data.
const DRAFTS = {
  type: 'object',
  properties: { report_md: str, findings_detail_md: str, needs_validation_md: str },
  required: ['report_md', 'findings_detail_md', 'needs_validation_md'],
}
const PROOF = {
  type: 'object',
  properties: { kind: { type: 'string', enum: ['command', 'check'] }, text: str, expect: str },
  required: ['kind', 'text'],
}
const SUMMARY = {
  type: 'object',
  properties: {
    posture: str,
    hardening: strs,
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          fingerprint: str, class: str, headline: str, plain: str, worst_case: str, proof: PROOF, fix: str,
          fix_code: { type: 'array', items: { type: 'object', properties: { file: str, code: str }, required: ['file', 'code'] } },
          needs_no_account: { type: 'boolean' }, fix_first_reason: { type: ['string', 'null'] },
          cwe: { type: 'array', items: { type: 'integer' } }, owasp: str,
        },
        required: ['fingerprint', 'class', 'headline', 'plain', 'worst_case', 'proof', 'fix', 'needs_no_account', 'cwe', 'owasp'],
      },
    },
    needs_validation: {
      type: 'array',
      items: {
        type: 'object',
        properties: { fingerprint: str, class: str, headline: str, plain: str, missing: str, next_step: str },
        required: ['fingerprint', 'class', 'headline', 'plain', 'missing', 'next_step'],
      },
    },
  },
  required: ['posture', 'hardening', 'findings', 'needs_validation'],
}
const [draft, simple] = await parallel([
  () => agent(`Your complete task prompt is the brief at ${rp.assignments[0].brief_path}. Read it in full and follow it exactly. Write no files; return the three drafts in full.`,
    { agentType: 'security-report-editor', model: 'sonnet', phase: 'Report', label: 'report-editor', schema: DRAFTS }),
  () => agent(`${CTX}\nWrite the simple summary for this run. Records: ${O}/findings.json. Hardening notes: the hunter hardening notes kept in ${O}/coverage-ledger.json. Return the summary object.`,
    { agentType: 'security-summary-writer', model: 'sonnet', phase: 'Report', label: 'summary-writer', schema: SUMMARY }),
])
const draftNote = draft
  ? `Write these report editor drafts verbatim to ${O}/REPORT.md, ${O}/FINDINGS-DETAIL.md, and ${O}/NEEDS-VALIDATION.md with Bash quoted heredocs whose delimiter does not occur in the text, then confirm each file's byte length.\n\n${JSON.stringify(draft)}\n\n`
  : 'The report editor produced no drafts; write the three reports yourself from findings.json and the ledger per Phase 6. '
const summaryCmd = `node ${S}/report/simple-summary.cjs --run ${O}${A.theme ? ` --theme ${A.theme}` : ''}${A.idPrefix ? ` --prefix ${A.idPrefix}` : ''}`
const simpleNote = simple
  ? `As the last step, after run_status is final: write this summary writer object as JSON to ${O}/summary.json with a Bash quoted heredoc whose delimiter does not occur in the text, then run \`${summaryCmd}\`. If it reports a mismatch with findings.json, fix only the named entries in summary.json from the records and rerun it.\n\n${JSON.stringify(simple)}\n\n`
  : 'The summary writer returned nothing: skip SIMPLE-SUMMARY and say so in incomplete_reason only if run_status is otherwise complete. '
const fin = await steward('finalize',
  `${draftNote}Check that report counts and verdicts match findings.json and the ledger, correct the files if not, run both validators, and set run_status "complete" only if every terminal condition in SKILL.md "Full audit workflow" holds; otherwise keep "incomplete" with exact reasons. Coverage critics and Phase 5 reviewers return their results to the workflow as structured output and are not required to write a result.json: never treat a missing critic or reviewer result file as a reason for "incomplete"; judge from the ledger, findings.json and the "critics", "final_critic" and "record_reviews" entries in run-metadata.json. A needs_validation record whose ledger unit stays "candidate" with its blocker is a final disposition, not an incomplete run.\n\n${simpleNote}Return counts {confirmed_by_severity, needs_validation, rejected, units_by_status} and run_status.`,
  'Report')

return {
  outputDir: O,
  run_status: fin.run_status,
  incomplete_reason: fin.incomplete_reason || stopReason || null,
  counts: fin.counts,
  waves: wave,
  agents_used: used,
  report: `${O}/REPORT.md`,
  summary: simple ? `${O}/SIMPLE-SUMMARY.html` : null,
}
