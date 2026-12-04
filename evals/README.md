# The eval

Does DNA make agents build better screens? Ten briefs, three conditions, the same agent:

| Condition | What the agent gets | Output |
| --- | --- | --- |
| `react` | React 19 + TypeScript, no component library | `src/Screen.tsx` |
| `react-dna` | React 19 + `@dna/web` + the DNA catalog | `src/Screen.tsx` |
| `spec` | The DNA catalog, `dna validate` and `dna shot` | `screen.json` |

Every run is a fresh folder outside the repo (`~/.dna-evals/<stamp>/…`), so no repo instructions leak in. Each condition's `conditions/<name>/AGENTS.md` (also copied as `CLAUDE.md`) is the only guidance; `briefs/*.md` is the brief.

What is scored, per run (`result.json`):

- **completed**: the output file exists and renders without a page error.
- **validity**: `spec` → issues from `validateScreen`; `react*` → `tsc --noEmit` errors.
- **a11y**: affected nodes summed across axe-core rules on the rendered screen (WCAG 2.x A and AA, colour contrast on) in light and dark. This is not a count of distinct rules or a proof of accessibility.
- **raw values**: hex, rgb, hsl and px/rem/em literals in the source. Plain React is allowed to use these; the count describes styling choices, not a failure in that condition.
- **repair effort**: how many check commands the agent ran (`dna validate`, `tsc`, `eslint`), how many writes, turns, cost and time.
- **shots**: web screenshots in both modes (and the phone for specs), for a human or a blind judge.

Run it: `pnpm --filter @dna/evals run -- --briefs 1-10 --conditions spec,react-dna,react --agents claude --parallel 2`. Results land in `runs/<stamp>/` (ignored) and the summary in `results/<stamp>/summary.md` (kept). `pnpm --filter @dna/evals report -- <stamp>` rebuilds the summary.

Needs Chrome (or `DNA_CHROMIUM`), and the `claude` and/or `codex` command logged in. Agents run with file edits allowed and a shell limited to reading, the checks and small scripts (`npx`, `node`, `python3`, `ls`, `cat`, `grep`, `sed` and the like).

The person's own agent setup stays out of the runs, or it would leak into every condition (a planning skill that waits for approval stalled the first attempt). Claude Code runs with `--setting-sources project`, no MCP servers and no skills; Codex runs with a `CODEX_HOME` under the run folder holding only a copy of the login and the model line of the config. Both still read the workspace's `AGENTS.md` / `CLAUDE.md`.

## Reading interrupted runs

The report retains every recorded run, but excludes runs with an explicit provider quota error from all aggregates, even when a partial output renders. `Runs` is the recorded count; `Eligible` is the denominator for completion and validity. A condition with no eligible runs has no percentage. Other errors and timeouts still count. Cost is the mean over eligible runs with a known cost, not total batch spend. Keep the per-run records to account for excluded spend.

The `2026-10-15-claude` batch hit the session limit in 27 of 30 runs. Its three uninterrupted runs are insufficient for a three-condition comparison. Do not interpret the original 10–20% completion rates as model performance.

## Measurement limits

- Completion means the screen renders; it does not mean every requirement or interaction works. Specs are explicitly layout-only; the React conditions may implement behaviour. Compare rendered output, not whole-product productivity.
- `checks` and `looks` count matching command attempts, including failed commands and help queries. `writes` counts file-edit tool events; shell scripts that write files are not counted. Claude turns and Codex completed items are different units.
- In the first Codex batch, validation works inside the agent sandbox but Chrome launch fails during `dna shot`. The outer scorer captures screenshots independently. These runs measure output quality under that restriction, not the full inspect-and-repair loop.
- Screenshots of an AppShell capture its initial, internally scrolling viewport. Lower content needs a separate visual review; a full-page screenshot does not expand that scroll container. Phone previews use react-native-web, not a physical device.
- One sample per brief and condition cannot establish reliability or generalise to other models. Record an explicit `--model` for future batches; the initial run metadata has `model: null` because it used CLI defaults. Codex cost is unavailable. Do not pool Claude and Codex turns, costs, or timings into a model comparison.

Reporting regression tests: `pnpm --filter @dna/evals test`.
