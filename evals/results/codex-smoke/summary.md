# Eval codex-smoke

1 runs: 1 briefs × spec × codex.

Completed: the output draws without a page error (a spec must validate first). Valid: zero validator issues (spec) or zero type errors in the agent's files (react). A11y: axe-core violations (WCAG 2.x A and AA, contrast on) in the screen, light / dark, mean over completed runs. Raw: hex, rgb, hsl and px/rem/em literals in the source. Checks: validate, tsc or eslint commands the agent ran; looks: shot or preview commands.

| Condition | Agent | Runs | Completed | Valid | A11y light | A11y dark | Raw values | Components | Checks | Looks | Writes | Turns | Cost $ | Minutes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| spec | codex | 1 | 100% | 100% | 0.0 | 0.0 | 0.0 | 16.0 | 2.0 | 2.0 | 0.0 | 22.0 | – | 2.4 |

## Runs

| Brief | Condition | Agent | Completed | Issues | A11y L/D | Raw | Components | Checks | Turns | Cost $ | Min | Notes |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 01-team-members | spec | codex | yes | 0 | 0/0 | 0 | 16 | 2 | 22 | – | 2.4 |  |

Shots and transcripts: `evals/runs/codex-smoke/<brief>-<condition>-<agent>/` (not committed).
