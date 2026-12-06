# DNA pilot: kaayo's release assistant and workspace settings

A disposable prototype that uses `@dna/web` in a real flow. It is hand-written JSX with local state, fake data and a scripted agent. Nothing is fetched and nothing is a model.

```sh
pnpm install
pnpm --filter @dna/prototype dev      # builds @dna/web's stylesheet, then starts Vite
pnpm --filter @dna/prototype test     # walks the scripted flow through the reducer
```

## The flow

1. **Releases** lists kaayo's releases. Press **Draft release** (or pick it in the assistant).
2. The assistant reads the 14 pull requests merged since 2.4.1, checks CI and proposes a **plan**. Press **Start**.
3. It writes the release notes, then proposes three changes (version, changelog, status page notice) in a **diff review**. Accept or reject each one. Rejecting the version stops the release.
4. It asks for **approval** to publish to production. **Publish** deploys, checks error rates and makes 2.5.0 live; **Deny** keeps it a draft.
5. **Agents** shows the run throughout: waiting on you, running, done. **Review** opens the assistant.

Stop, New chat, the follow-up suggestions and a few canned questions ("What shipped last week?", "Why was 2.3.2 rolled back?") also work.

## Workspace workflow

Settings is now an active route (`#/settings`): edit name, URL and access, save asynchronously, recover from rejection or a simulated connection failure, and discard to the last saved values. State survives route navigation within the tab, including in-flight saves; reload resets this disposable demo.

**Ask for a summary** opens a scripted assistant request with a rendered preview and DiffReview. **Preview proposed card** brings the preview into view before deciding. Accept inserts the same validated summary Card above the form; Reject and Undo remove it. The form's input instances and unsaved edits stay intact. Saved values feed the preview, runtime spec and generated diff lines. This is one bounded structural region, not a spec runtime for the app.

See [WORKFLOW-CHECK.md](WORKFLOW-CHECK.md) for failure controls, reproducible browser checks and the real-phone/unfamiliar-person completion gates. Those human/device gates remain pending.

The sidebar follows the saved workspace name (initially kaayo). Settings uses a token-bounded form width and its own assistant conversation, with help for access, saving and URLs. Release chat stays separate. Facilitator controls live in a dialog opened by **Test controls**, visible only with `?demo=1`. The assistant uses typography and functional icons, without an automatic logo symbol.

For design previews, see [the expressive vocabulary gallery](../../examples/expressive/README.md) and [the theme comparison](../../examples/themes/demo/README.md). This pilot exercises interactions with scripted responses; it does not generate arbitrary screens from a prompt.

`node --import tsx apps/prototype/scripts/check-chat-layout.mjs` (from the repository root) checks that the panel and conversation fill their dock/sheet at desktop and phone widths in both modes. This catches unused canvas strips that an overflow-only check misses.

## Files

- `src/fixtures.ts`: releases, pull requests, past agent runs.
- `src/state.ts`: the one reducer. Every action in it is something a spec would need to say.
- `src/agent.ts`: the scripted agent, as timed beats.
- `src/store.tsx`: plays the beats and exposes the moves screens make.
- `src/App.tsx`, `src/Assistant.tsx`, `src/screens/`: the UI, built only from `@dna/web` components.
- `SPEC-GAPS.md`: every place a JSON spec would have needed to "do something", and the component gaps the pilot hit.

- `src/settings.ts`, `settings-store.tsx`: session controller, validation and asynchronous demo saves, subscribed above the routes.
- `src/settings-summary.ts`, `WorkspaceSummaryRequest.tsx`: validated structural region and assistant review.
- `scripts/check-workflow.mjs`: repeatable Chromium interaction/accessibility checks.
