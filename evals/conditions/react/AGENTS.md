# Instructions

Stack: React 19 with TypeScript, nothing else. No component library is available and none may be added.

- Write the screen in `src/Screen.tsx` as a named export `Screen`, a component that takes no props. The host renders `<Screen />` into an empty page; it adds nothing else.
- Styles: a `src/screen.css` imported from `Screen.tsx`, or inline styles. Dark mode follows `prefers-color-scheme: dark`.
- Check: `npx tsc --noEmit` must pass with no errors.

The task itself is described in `TASK.md`; the brief is `BRIEF.md`.
