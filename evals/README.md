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
- **a11y**: axe-core violations on the rendered screen (WCAG 2.x A and AA, colour contrast on) in light and dark.
- **raw values**: hex, rgb, hsl and px/rem/em literals in the source (token drift).
- **repair effort**: how many check commands the agent ran (`dna validate`, `tsc`, `eslint`), how many writes, turns, cost and time.
- **shots**: web screenshots in both modes (and the phone for specs), for a human or a blind judge.

Run it: `pnpm --filter @dna/evals run -- --briefs 1-10 --conditions spec,react-dna,react --agents claude --parallel 2`. Results land in `runs/<stamp>/` (ignored) and the summary in `results/<stamp>/summary.md` (kept). `pnpm --filter @dna/evals report -- <stamp>` rebuilds the summary.

Needs Chrome (or `DNA_CHROMIUM`), and the `claude` and/or `codex` command logged in. Agents run with file edits allowed and a shell limited to reading, the checks and small scripts (`npx`, `node`, `python3`, `ls`, `cat`, `grep`, `sed` and the like).

The person's own agent setup stays out of the runs, or it would leak into every condition (a planning skill that waits for approval stalled the first attempt). Claude Code runs with `--setting-sources project`, no MCP servers and no skills; Codex runs with a `CODEX_HOME` under the run folder holding only a copy of the login and the model line of the config. Both still read the workspace's `AGENTS.md` / `CLAUDE.md`.
