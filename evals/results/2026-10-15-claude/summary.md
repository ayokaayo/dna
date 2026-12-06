# Eval 2026-10-15-claude

30 recorded runs across 10 briefs; conditions: react, react-dna, spec; agents: claude. Recorded runs need not cover the full planned matrix.

**Interrupted experiment:** 27 quota-limited runs are excluded from every aggregate, including runs whose partial output renders. Their raw results remain below. These unequal samples cannot establish a comparison across conditions.

Eligible: recorded runs without an explicit provider quota error. Completed and Valid percentages use eligible runs as their denominator. Completed: the output draws without a page error (a spec must validate first). Valid: zero validator issues (spec) or zero type errors in the agent's files (react). A11y: affected nodes summed across axe-core rules (WCAG 2.x A and AA, contrast on), light / dark, mean over completed eligible runs. Raw: hex, rgb, hsl and px/rem/em literals in the source; these are allowed in plain React. Checks: validate, tsc or eslint commands the agent ran; looks: shot or preview commands. Effort and cost are means over eligible runs with agent data, not total batch spend.

| Condition | Agent | Runs | Eligible | Quota-limited | Completed | Valid | A11y light | A11y dark | Raw values | Components | Checks | Looks | Writes | Turns | Cost $ | Minutes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| react | claude | 10 | 1 | 9 | 100% | 100% | 13.0 | 0.0 | 221.0 | 0.0 | 2.0 | 0.0 | 6.0 | 19.0 | 2.30 | 4.1 |
| react-dna | claude | 10 | 0 | 10 | – | – | – | – | – | – | – | – | – | – | – | – |
| spec | claude | 10 | 2 | 8 | 100% | 100% | 0.0 | 0.0 | 0.0 | 12.5 | 2.5 | 2.0 | 2.5 | 32.5 | 2.70 | 3.0 |

## Runs

| Brief | Condition | Agent | Completed | Issues | A11y L/D | Raw | Components | Checks | Turns | Cost $ | Min | Notes |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 01-team-members | react | claude | yes | 0 | 13/0 | 221 | 0 | 2 | 19 | 2.30 | 4.1 |  |
| 01-team-members | react-dna | claude | yes | 0 | 0/0 | 0 | 17 | 1 | 44 | 4.36 | 6.5 | quota-limited; excluded from aggregates |
| 01-team-members | spec | claude | yes | 0 | 0/0 | 0 | 15 | 3 | 37 | 3.47 | 4.0 |  |
| 02-release-review | react | claude | no | 0 | – | 0 | 0 | 0 | 7 | 0.43 | 0.9 | quota-limited; excluded from aggregates; render failed: Build failed with 1 error: |
| 02-release-review | react-dna | claude | yes | 0 | 0/0 | 0 | 15 | 2 | 52 | 2.40 | 2.5 | quota-limited; excluded from aggregates |
| 02-release-review | spec | claude | yes | 0 | 0/0 | 0 | 10 | 2 | 28 | 1.93 | 2.1 |  |
| 03-billing-plan | react | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 03-billing-plan | react-dna | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 03-billing-plan | spec | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 04-inbox-triage | react | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 04-inbox-triage | react-dna | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 04-inbox-triage | spec | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 05-onboarding-profile | react | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 05-onboarding-profile | react-dna | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 05-onboarding-profile | spec | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 06-metrics-dashboard | react | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 06-metrics-dashboard | react-dna | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 06-metrics-dashboard | spec | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 07-agent-runs | react | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 07-agent-runs | react-dna | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 07-agent-runs | spec | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 08-notification-settings | react | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 08-notification-settings | react-dna | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 08-notification-settings | spec | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 09-project-files | react | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 09-project-files | react-dna | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 09-project-files | spec | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 10-incident-detail | react | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 10-incident-detail | react-dna | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |
| 10-incident-detail | spec | claude | no | 0 | – | 0 | 0 | 0 | 1 | 0.00 | 0.0 | quota-limited; excluded from aggregates |

Shots and transcripts: `evals/runs/2026-10-15-claude/<brief>-<condition>-<agent>/` (not committed).
