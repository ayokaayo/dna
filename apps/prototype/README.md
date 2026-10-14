# DNA pilot: Meridian's release assistant

A disposable prototype that uses `@dna/web` in a real flow. It is hand-written JSX with local state, fake data and a scripted agent. Nothing is fetched and nothing is a model.

```sh
pnpm install
pnpm --filter @dna/prototype dev      # builds @dna/web's stylesheet, then starts Vite
pnpm --filter @dna/prototype test     # walks the scripted flow through the reducer
```

## The flow

1. **Releases** lists Meridian's releases. Press **Draft release** (or pick it in the assistant).
2. The assistant reads the 14 pull requests merged since 2.4.1, checks CI and proposes a **plan**. Press **Start**.
3. It writes the release notes, then proposes three changes (version, changelog, status page notice) in a **diff review**. Accept or reject each one. Rejecting the version stops the release.
4. It asks for **approval** to publish to production. **Publish** deploys, checks error rates and makes 2.5.0 live; **Deny** keeps it a draft.
5. **Agents** shows the run throughout: waiting on you, running, done. **Review** opens the assistant.

Stop, New chat, the follow-up suggestions and a few canned questions ("What shipped last week?", "Why was 2.3.2 rolled back?") also work.

## Files

- `src/fixtures.ts`: releases, pull requests, past agent runs.
- `src/state.ts`: the one reducer. Every action in it is something a spec would need to say.
- `src/agent.ts`: the scripted agent, as timed beats.
- `src/store.tsx`: plays the beats and exposes the moves screens make.
- `src/App.tsx`, `src/Assistant.tsx`, `src/screens/`: the UI, built only from `@dna/web` components.
- `SPEC-GAPS.md`: every place a JSON spec would have needed to "do something", and the component gaps the pilot hit.
