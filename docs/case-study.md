# DNA, a case study (outline)

Written for a design-systems architecture panel. Every number below is either measured in this repo or marked **[fill]** with where it comes from. Keep it honest: a measured small number beats a claimed big one.

## 1. The problem

Agents can write UI; they cannot be trusted with a design system. Left to themselves they invent props, reach for raw colours and lengths, forget dark mode and accessibility, and drift from the system a little more with every screen. Design systems answer with documentation, which an agent reads once and then ignores. The question DNA set out to answer: what does a design system look like when its first reader is an agent and its guarantees are checked, not described?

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

| Condition | Completed | Valid | A11y violations (light / dark) | Raw values | Checks | Turns | Cost | Minutes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Plain React | **[fill]** | | | | | | | |
| React + DNA | **[fill]** | | | | | | | |
| DNA specs | **[fill]** | | | | | | | |

Source: `evals/results/<stamp>/summary.md` **[fill stamp]**. Add the two screenshots that make the point: the same brief in all three conditions, light and dark. State what the eval does not measure (visual quality is judged by eye; one agent; ten briefs) and what surprised you.

## 6. What it is made of

Counts, from the repo at the time of writing: 63 contracts; 221 tokens and 46 contrast checks per theme; web and native test suites (axe on every example on the web); 6 example screens validated in CI; one pilot app. **[fill exact test counts from `pnpm test`]**

## 7. What I would do differently

Honest list. Candidates: the library site came before the agent loop; breadth of components before polish of a few; the "framework" detour and how it was caught.

## 8. Where to look

The site: https://dna.miguelangelo.tech. The repo. The 60-second theme recording **[fill when slice 2 lands]**.
