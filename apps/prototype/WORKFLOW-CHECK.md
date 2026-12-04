# Workspace workflow: completion gates

Status: built; real-phone and unfamiliar-person gates have not run. A transient dependency accessibility issue remains recorded below.

## Run locally

```sh
pnpm --filter @dna/prototype dev --host 0.0.0.0 --port 4304
# Ordinary participant view:
# http://localhost:4304/#/settings
# Facilitator view with failure controls:
# http://localhost:4304/?demo=1#/settings
node --import tsx apps/prototype/scripts/check-workflow.mjs
node --import tsx apps/prototype/scripts/check-chat-layout.mjs
```

The checker uses repository Playwright/Chromium and writes results and screenshots to `generated/workflow/`. `PILOT_URL` can point to a production preview instead. The app has no backend. All saves are simulated; refreshing resets settings, drafts and structural decisions. Leaving Settings within the app preserves them and does not cancel an in-flight save.

Reserved slugs: `taken`, `admin`, `support`. In the facilitator view, open **Test controls**, press **Fail next save**, then **Done**. This arms one connection failure for the next valid submission; retry uses whatever is currently in the form. Hide controls from the unfamiliar participant by replacing the URL with `/#/settings` without reloading after arming the failure. Do not coach them through the error.

## Unfamiliar-person task

Give these instructions to someone who has not seen the implementation:

> You manage a workspace. Rename it to Studio kaayo, set its URL to studio-kaayo and allow all workspace members to access new projects. Save your changes. If something goes wrong, finish the task without losing your work. Ask the assistant for a summary. Before accepting, explain what you think will change; then accept it and find the result. Change the name again without saving, undo the assistant's change, and discard your unsaved name change.

Before starting, arm the one-shot failure and hide the facilitator controls as above. Record start/end times, whether they completed each step, errors, hesitation points, their explanation of the proposed change, and every assist. **Pass means every step completed with zero assistance.** A prompted success is useful evidence but not a pass. A JSON diff that the participant cannot understand is a finding, not permission to coach it away.

## Real-phone task

On a physical phone on the same LAN, open the server's Network URL printed by Vite, with `/#/settings`. Record device, OS, browser/version, orientation and date. Do not substitute device emulation or React Native rendered in a desktop browser.

1. Navigate to Settings using the mobile sidebar. Edit all fields using the on-screen keyboard.
2. Save `taken` as the URL. Correct it after rejection and save again. Check focus, visible errors and retained name/access values.
3. Arm a connection failure through the facilitator URL. Save, recover and retry. Navigate away during another save; return and check the result.
4. Open the assistant and use Preview proposed card to inspect the visual result before accepting. Reject the summary, undo that rejection, accept it, then use View settings. Check the sheet closes and the summary appears. Undo the change and verify the draft remains.
5. Repeat the critical save/review flow in dark mode; check keyboard occlusion, scrolling, tappability and text truncation. Record any assist or obstruction.

**Pass means all tasks work on the recorded physical device without blocking layout, input or focus issues.** The milestone stays **built, gates pending** until this and the unfamiliar-person gate pass. Passing these two small runs is still not cross-browser or accessibility certification.

## Evidence record

| Gate | Device/person | Date | Time / assists | Result |
|---|---|---|---|---|
| Automated Chromium workflow | 1440px and 390px, light/dark | Generated results | Scripted | See generated/workflow/results.json |
| Physical phone | Not yet run | — | — | Pending |
| Unfamiliar person | Not yet run | — | — | Pending |

## Scope learned

- DNA's existing fields, status messages, pending button, shell and DiffReview can support this bounded workflow in host code.
- The host still owns validation, asynchronous state, navigation lifetime, field focus and saved-value binding. No generic spec behavior/runtime was added.
- The assistant's structural request inserts one validated Card into a dedicated JSON region. The rest of the live form remains JSX. Generated diff lines and rendered summary derive from the same saved data; changing saved values refreshes the content without changing the accepted structure.
- Accept renders the validated candidate; Reject and Undo render the baseline. The form remains at a stable React position, preserving uncontrolled input instances.

## Known accessibility finding

Navigating away after activating a focused pending Save button can leave React Aria's live announcement referring to the removed button for up to seven seconds. Axe reports `role-img-alt` on that temporary announcement. The checker records every occurrence and recognizes only missing references inside `data-live-announcer`; unrelated violations still fail. This finding is **not a clean accessibility pass**. See `docs/reviews/2026-10-15-claude-workflow-implementation.md` for the local dependency source diagnosis. Resolve or verify the upstream lifecycle before claiming screen-reader completion. No private announcer API or DOM cleanup workaround is used.

Settings and Releases keep separate conversations. New chat clears only the current conversation and keeps saved settings and the accepted summary. Ask for a summary again to reopen its current decision and Undo it. Starting another release preserves the workspace conversation and review request.
