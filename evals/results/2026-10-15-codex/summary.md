# Eval 2026-10-15-codex

30 recorded runs across 10 briefs; conditions: react, react-dna, spec; agents: codex. Recorded runs need not cover the full planned matrix.

Eligible: recorded runs without an explicit provider quota error. Completed and Valid percentages use eligible runs as their denominator. Completed: the output draws without a page error (a spec must validate first). Valid: zero validator issues (spec) or zero type errors in the agent's files (react). A11y: affected nodes summed across axe-core rules (WCAG 2.x A and AA, contrast on), light / dark, mean over completed eligible runs. Raw: hex, rgb, hsl and px/rem/em literals in the source; these are allowed in plain React. Checks: validate, tsc or eslint commands the agent ran; looks: shot or preview commands. Effort and cost are means over eligible runs with agent data, not total batch spend.

| Condition | Agent | Runs | Eligible | Quota-limited | Completed | Valid | A11y light | A11y dark | Raw values | Components | Checks | Looks | Writes | Turns | Cost $ | Minutes |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| react | codex | 10 | 10 | 0 | 100% | 100% | 32.4 | 13.8 | 532.2 | 0.0 | 1.9 | 0.0 | 1.9 | 10.8 | – | 6.7 |
| react-dna | codex | 10 | 10 | 0 | 100% | 100% | 0.0 | 0.0 | 0.0 | 16.8 | 2.0 | 0.0 | 1.3 | 16.6 | – | 3.2 |
| spec | codex | 10 | 10 | 0 | 100% | 100% | 0.0 | 0.0 | 0.0 | 14.5 | 2.0 | 2.1 | 0.0 | 17.1 | – | 2.2 |

## Runs

| Brief | Condition | Agent | Completed | Issues | A11y L/D | Raw | Components | Checks | Turns | Cost $ | Min | Notes |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 01-team-members | react | codex | yes | 0 | 53/2 | 580 | 0 | 2 | 13 | – | 6.6 |  |
| 01-team-members | react-dna | codex | yes | 0 | 0/0 | 0 | 15 | 2 | 21 | – | 3.4 |  |
| 01-team-members | spec | codex | yes | 0 | 0/0 | 0 | 16 | 2 | 17 | – | 2.6 |  |
| 02-release-review | react | codex | yes | 0 | 64/23 | 565 | 0 | 2 | 9 | – | 5.3 |  |
| 02-release-review | react-dna | codex | yes | 0 | 0/0 | 0 | 15 | 2 | 18 | – | 2.7 |  |
| 02-release-review | spec | codex | yes | 0 | 0/0 | 0 | 15 | 2 | 15 | – | 1.7 |  |
| 03-billing-plan | react | codex | yes | 0 | 1/0 | 538 | 0 | 2 | 10 | – | 6.3 |  |
| 03-billing-plan | react-dna | codex | yes | 0 | 0/0 | 0 | 21 | 3 | 17 | – | 3.0 |  |
| 03-billing-plan | spec | codex | yes | 0 | 0/0 | 0 | 12 | 2 | 20 | – | 2.1 |  |
| 04-inbox-triage | react | codex | yes | 0 | 20/20 | 542 | 0 | 2 | 12 | – | 7.0 |  |
| 04-inbox-triage | react-dna | codex | yes | 0 | 0/0 | 0 | 18 | 2 | 17 | – | 2.9 |  |
| 04-inbox-triage | spec | codex | yes | 0 | 0/0 | 0 | 16 | 2 | 17 | – | 2.0 |  |
| 05-onboarding-profile | react | codex | yes | 0 | 29/21 | 417 | 0 | 2 | 11 | – | 5.0 |  |
| 05-onboarding-profile | react-dna | codex | yes | 0 | 0/0 | 0 | 18 | 2 | 18 | – | 3.0 |  |
| 05-onboarding-profile | spec | codex | yes | 0 | 0/0 | 0 | 13 | 2 | 15 | – | 1.6 |  |
| 06-metrics-dashboard | react | codex | yes | 0 | 9/54 | 553 | 0 | 2 | 13 | – | 7.4 |  |
| 06-metrics-dashboard | react-dna | codex | yes | 0 | 0/0 | 0 | 15 | 1 | 11 | – | 2.7 |  |
| 06-metrics-dashboard | spec | codex | yes | 0 | 0/0 | 0 | 14 | 2 | 16 | – | 2.0 |  |
| 07-agent-runs | react | codex | yes | 0 | 52/0 | 503 | 0 | 2 | 9 | – | 6.7 |  |
| 07-agent-runs | react-dna | codex | yes | 0 | 0/0 | 0 | 16 | 2 | 17 | – | 3.1 |  |
| 07-agent-runs | spec | codex | yes | 0 | 0/0 | 0 | 16 | 2 | 18 | – | 2.1 |  |
| 08-notification-settings | react | codex | yes | 0 | 13/1 | 419 | 0 | 1 | 9 | – | 4.5 |  |
| 08-notification-settings | react-dna | codex | yes | 0 | 0/0 | 0 | 14 | 2 | 16 | – | 3.0 |  |
| 08-notification-settings | spec | codex | yes | 0 | 0/0 | 0 | 12 | 2 | 17 | – | 2.4 |  |
| 09-project-files | react | codex | yes | 0 | 33/17 | 650 | 0 | 2 | 13 | – | 10.0 |  |
| 09-project-files | react-dna | codex | yes | 0 | 0/0 | 0 | 18 | 2 | 16 | – | 4.5 |  |
| 09-project-files | spec | codex | yes | 0 | 0/0 | 0 | 19 | 2 | 19 | – | 3.7 |  |
| 10-incident-detail | react | codex | yes | 0 | 50/0 | 555 | 0 | 2 | 9 | – | 8.4 |  |
| 10-incident-detail | react-dna | codex | yes | 0 | 0/0 | 0 | 18 | 2 | 15 | – | 3.4 |  |
| 10-incident-detail | spec | codex | yes | 0 | 0/0 | 0 | 12 | 2 | 17 | – | 2.4 |  |

Shots and transcripts: `evals/runs/2026-10-15-codex/<brief>-<condition>-<agent>/` (not committed).
