# DNA, a case study (outline)

Written for a design-systems architecture panel. Every number below is either measured in this repo or marked **[fill]** with where it comes from. Keep it honest: a measured small number beats a claimed big one.

## 1. The problem

Agents can produce convincing UI while missing accessibility requirements or a system's component rules. Documentation alone cannot enforce those rules. The question DNA set out to answer: what does a design system look like when its first reader is an agent and its guarantees are checked, not described?

## 2. What DNA is, in one paragraph

An agent-native design system kit. Zod contracts are the protocol: one per component (63), each with props, slots, placement and composition rules, examples and an accessibility promise. Two renderers implement every contract, React on the web and React Native on the phone. Tokens are generated from about twenty theme parameters, with every text role's contrast proved in light and dark at build time. A `dna` command validates screens, writes the catalog agents read, draws any screen on both platforms, and mints themes. Nothing in DNA calls a model: it is the thing an agent uses, not an agent.

## 3. Decisions a panel would ask about

Each one: the choice, the alternative, why, and what it cost. Sources: `docs/handoff.md` decisions log, `docs/ai-native.md`.

- **Contracts as the source of truth**, not stories or a Figma file. Generated docs (`llms.txt`, `components/<Name>.json`) can never drift because they are built from the contracts.
- **Validation returns codes, paths and suggestions**, not prose, so an agent repairs by rule. Measured: repair effort in the eval (section 5).
- **Themes are parameters, not tokens.** Twenty inputs, 221 tokens out, 46 contrast checks per theme, roles walked along their scales until they pass. The day subtle text was found at 3.5:1 on a field, the fix was one rule, and every theme got it.
- **Specs for layout, code for behaviour.** The pilot (`apps/prototype`, `SPEC-GAPS.md`) showed 21 things a layout spec cannot say; the answer was to keep specs small and let apps be code with the lint and types as guardrails, not to build a runtime (json-render and A2UI exist).
- **One contract, two platforms.** What it took: size classes measured on the container, placement rules shared with the renderers, a phone preview through react-native-web.
- **Guardrails over guidelines.** `dna validate`, `dna/no-raw-values`, TypeScript on props, axe in every component test, contrast in the generator.

## 4. The agent loop

Catalog → spec → validate → shot → fix, with `dna preview` for a person watching. The Agent Skill (`.agents/skills/dna/SKILL.md`) is the whole instruction set; it fits on one page. Show one real transcript excerpt: an issue with a code and a path, the fix, the clean report, the PNG.

## 5. Evidence: the eval

Ten briefs, the same agent, three conditions: plain React, React with `@dna/web`, DNA specs. Scored automatically: completion, validity, axe violations in light and dark, raw values in the source, checks the agent ran, turns, cost, time. Harness: `evals/`; method: `evals/README.md`.

**Completed batch, 2026-10-15:** all ten briefs ran in all three conditions (30 runs), with no quota interruptions. All outputs rendered and passed their type or spec checks. The visual review covers all 60 stored web screenshots (light and dark) and ten spec phone previews.

| Condition | Completed | Valid | A11y affected nodes (light / dark) | Raw values | Checks | Codex items | Cost | Minutes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Plain React | 10/10 | 10/10 | 32.4 / 13.8 | 532.2 | 1.9 | 10.8 | unavailable | 6.71 |
| React + DNA | 10/10 | 10/10 | 0 / 0 | 0 | 2.0 | 16.6 | unavailable | 3.17 |
| DNA specs | 10/10 | 10/10 | 0 / 0 | 0 | 2.0 | 17.1 | unavailable | 2.24 |

Except completion and validity, values are per-run means. Source: [the complete Codex results](../evals/results/2026-10-15-codex/summary.json). A11y counts affected nodes summed across axe rules, not distinct rule types. Plain React permits raw styling values; their count is not a defect score. DNA outputs took less time in this batch, but output scope differed: specs are layout-only and some React screens added features such as charts. This does not establish a general productivity advantage.

The Claude batch exhausted its quota: 27 of 30 runs were interrupted, including two that produced renderable partial screens. [Its report](../evals/results/2026-10-15-claude/summary.md) retains those records but excludes them from aggregates. Only one plain React and two spec runs completed without quota interruption; there is no complete three-condition Claude comparison.

The same team-members brief, captured in both modes:

| Condition | Light | Dark |
| --- | --- | --- |
| Plain React | [Screenshot](../evals/results/2026-10-15-codex/evidence/team-react-light.png) | [Screenshot](../evals/results/2026-10-15-codex/evidence/team-react-dark.png) |
| React + DNA | [Screenshot](../evals/results/2026-10-15-codex/evidence/team-react-dna-light.png) | [Screenshot](../evals/results/2026-10-15-codex/evidence/team-react-dna-dark.png) |
| DNA specs | [Screenshot](../evals/results/2026-10-15-codex/evidence/team-spec-light.png) | [Screenshot](../evals/results/2026-10-15-codex/evidence/team-spec-dark.png) |

Visual review of this brief: plain React has a coherent hierarchy, avatars beside the names and integrated row actions, despite its 53 light-mode and two dark-mode contrast findings. Both DNA outputs maintain their shared typography, controls and dark theme, with no automated axe findings. However, the spec repeats members in a separate action list, and React + DNA puts the avatars in a separate strip. Neither places the avatars alongside each member's name as requested. The spec's [phone preview](../evals/results/2026-10-15-codex/evidence/team-spec-phone-light.png) reflows the table into labelled blocks; this is react-native-web, not a device test. Automated validity is useful evidence, but it does not establish that every brief requirement is met.

Across the full batch, the DNA screens kept their typography, controls and themes consistent with no automated axe findings. Several plain React screens had thoughtful layouts but lost text contrast in dark mode; compare the release review in [plain React](../evals/results/2026-10-15-codex/evidence/release-react-dark.png) and [React + DNA](../evals/results/2026-10-15-codex/evidence/release-react-dna-dark.png). DNA still produced omissions and awkward arrangements, including detached avatars and verbose mobile file headers. [The visual review](../evals/results/2026-10-15-codex/visual-review.md) records observations for every brief without assigning a subjective winner.

Limits: one sample per brief and condition; no blind visual panel; no interaction or requirement-completeness score. Specs are layout-only, while React can include behaviour. Codex could validate inside its sandbox but could not launch Chrome to inspect its own screenshots; the outer scorer captured these images afterwards. AppShell screenshots show the initial scroll viewport, so this review does not cover lower sections outside that viewport or alternate states behind controls. CLI defaults were used and the configured model was not recorded in the result metadata. The full inspect-and-repair loop and reproducibility with a pinned model remain unproven. See [measurement details](../evals/README.md#measurement-limits).

## 6. What it is made of

Counts, from the repo at the time of writing: 63 contracts; 221 tokens and 46 contrast checks per theme; web and native test suites (axe on every example on the web); 6 example screens validated in CI; one pilot app. `pnpm test` on 2026-10-15 passed 11 tasks, with 10 restored from the local Turbo cache and the eval tests executed fresh. Reported test counts: web 461, native 406, tokens 37, contracts 32, ESLint plugin 15, preview 10, CLI 6, prototype 4, eval reporting 3 (974 total). This is a mix of cached and fresh verification, not a new end-to-end execution of every suite.

## 7. What I would do differently

Honest list. Candidates: the library site came before the agent loop; breadth of components before polish of a few; the "framework" detour and how it was caught.

## 8. Where to look

The site: https://dna.miguelangelo.tech. The repo. The 60-second theme recording **[fill when slice 2 lands]**.
