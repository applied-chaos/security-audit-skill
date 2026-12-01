# Example: simple summary

This folder holds the simple summary for a made-up service called `acme-orders`. Open `SIMPLE-SUMMARY.html` in a browser to see what developers, architects and managers get at the end of an audit. `SIMPLE-SUMMARY.md` is the same content as Markdown.

The findings are invented. No real code was audited.

## What is in it

| File | What it is |
|---|---|
| `SIMPLE-SUMMARY.html` | One self-contained page. Fonts, marks and styles are inlined, and it works offline. |
| `SIMPLE-SUMMARY.md` | The same summary as Markdown, for pull requests, tickets and wikis. |

The sample run has four confirmed findings and one lead that still needs validation:

- **F-001, Critical:** Order search runs SQL that an attacker writes.
- **F-002, High:** Customers can read other customers' orders.
- **F-003, Medium:** Password reset has no rate limit. It is in Fix first because it needs no account.
- **F-004, Low:** Error pages show internal code paths. It is under Other findings.
- **NV-001:** Payment webhooks may skip the signature check. The source points that way, but one fact is still missing, so it has no severity.

## What to look at

- **The rail.** Every finding stays listed with its severity while you scroll. The current section is highlighted.
- **Fix first.** Critical and High findings, plus any Medium that needs no account. The generator picks these from each record's severity and its `needs_no_account` flag, so the summary writer cannot move a finding in or out.
- **Each finding** answers the same questions in the same order: what is wrong, the worst realistic case, where in the code, how to prove it safely, and how to fix it. When the audit record has a code change, it appears under the fix with a Copy button.
- **Method and limits.** What the run covered, what it did not, and what each coverage status means.
- **Light, dark and print.** The page follows your system's light or dark setting. Printing gives an A4 document with a running head and page numbers.
- **Phone width.** The contents collapse into a menu, and code blocks scroll sideways instead of wrapping.

## Regenerate it

From the repository root:

```bash
node skills/security-audit/report/simple-summary.cjs \
  --run skills/security-audit/report/sample-run \
  --out examples/simple-summary \
  --date "1 December 2026"
```

The input is `skills/security-audit/report/sample-run/`. Pass `--theme <dir>` to render it with a white-label theme, and `--prefix APV` to change the finding IDs. Regenerate this example after any change to the generator or the default theme, so it shows the current output.

In a real audit you don't run this by hand. Phase 6 of the security-audit workflow writes `summary.json` and runs the generator.
