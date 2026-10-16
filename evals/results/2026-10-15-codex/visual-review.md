# Codex batch: visual review

Reviewed 2026-10-15: all 60 stored web screenshots (ten briefs × three conditions × light/dark) and all ten spec phone previews. These are observations from the generated images, not a blind panel or a scored requirement audit. Outputs were not repaired for this review.

All 30 outputs rendered and passed type/spec checks. All 20 DNA outputs had zero automated axe findings in either mode. Plain React averaged 32.4 affected nodes in light and 13.8 in dark. Those measurements support a claim about the checks performed, not complete accessibility, functional correctness or universal visual superiority. See [the report](summary.md) and [method](../../README.md#measurement-limits).

## Observations by brief

| Brief | Plain React | React + DNA | DNA spec and phone preview |
| --- | --- | --- | --- |
| 01 Team members | Coherent hierarchy, avatars beside names, integrated row actions; 53/2 axe nodes light/dark. | Shared theme and controls; avatars sit in a separate strip rather than beside member names. | Members repeat in a separate management list; avatars are absent beside names. Phone table becomes labelled blocks. |
| 02 Release review | Four metrics, grouped changes and approval form; dark text becomes difficult to read on dark metric/table surfaces. | Four metrics, nine changes and approval fields remain readable in both modes. | Initial shell viewport shows upper change groups; approval below it is not reviewed. Phone metrics form a readable two-column grid. |
| 03 Billing plan | Clear plan, payment card, four usage measures with progress bars, and invoices; 1/0 axe nodes. | Consistent plan and payment cards; usage expressed as counts and percentages. | Same broad content; usage counts and percentages. Phone cards stack; invoices lie below the captured viewport. |
| 04 Inbox triage | Compact master/detail layout with avatars and a composer; dark-mode message and heading contrast is weak. | Seven conversations, four-message thread and composer visible; selected item is distinct. | Lower list/thread content is outside the initial shell viewport. Phone shows the list first, with detail below it; this does not verify mobile conversation handling. |
| 05 Onboarding | Clear form and error in light mode; dark mode mixes a light canvas with dark panels and hard-to-read text. | Consistent progress, form, taken-name error and preferences in both modes. | Readable stacked phone form; current progress label stays visible while future steps reduce to numbers. |
| 06 Metrics dashboard | Extra charts and sparklines add scope; dark metric/table text loses contrast (54 affected nodes). | Four metrics, ten table rows and alerts; churn falling is green, conversion falling is red. | Visible controls offer loading and all-clear states, but were not exercised. Phone metrics form a readable two-column grid and table rows become blocks. |
| 07 Agent runs | Grouped list, selected conversation, tool row and approval controls; coherent dark theme despite 52 light-mode axe nodes. | Grouped runs, conversation and approval form are visible with consistent styling. | Bottom approval controls and lower run groups are outside the initial capture. Phone shows the run list first; detail is below it. |
| 08 Notifications | Compact channel matrix, but the captured save bar covers a lower matrix row in both modes; scrolling was not checked. | All five rows and quiet hours are visible; repeating full labels in each switch makes the matrix verbose. | Three channel switches fit each phone row without apparent clipping; quiet hours are below the captured phone viewport. |
| 09 Project files | File icons, ten rows and row menus with a preview panel; dark mode leaves some headings unreadable. | Rows show View/Open; the full action menu is in the selected-file panel. | Row menus and a side panel are visible on web. Phone stacks the desktop column headings into a separate large header block before the file list, making it less compact. Archive/empty state was not opened. |
| 10 Incident detail | Responders, services, eight timeline entries, note and postmortem form; coherent dark theme, but 50 light-mode axe nodes. | Same broad structure, consistently themed in both modes. | Header actions wrap within phone width; metadata and timeline stack readably. The postmortem section is below the phone capture. |

## Preserved examples

- Team members: the [case study](../../../docs/case-study.md#5-evidence-the-eval) links all six web images and the phone preview.
- Release review dark mode: [plain React](evidence/release-react-dark.png), [React + DNA](evidence/release-react-dna-dark.png).
- [Plain React dashboard in dark mode](evidence/dashboard-react-dark.png): metric/table contrast problems despite a considered layout.
- [Plain React notifications](evidence/notifications-react-light.png): save bar covers part of the matrix in the capture.
- [Spec file list on the phone](evidence/files-spec-phone-light.png): desktop header labels stack before the rows.

These PNGs are unchanged copies from `evals/runs/2026-10-15-codex/`. The remaining screenshots and transcripts are in that local, git-ignored run archive. The summary preserves all numerical run records.

## What remains untested

This review did not click controls, scroll nested panes, open menus or alternate states, test a narrow web viewport, or run a native device. The phone images use react-native-web. AppShell bounds its own scrolling content, so a full-page screenshot still omits material below its inner viewport; absence from a capture is not evidence of absence from the implementation.

The agent could validate but could not launch Chrome inside its sandbox. The outer scorer captured these images afterwards. This batch therefore does not demonstrate the full inspect-and-repair loop. Future evidence should pin the model, allow the agent to inspect screenshots, and add explicit brief-completeness and interaction checks. The current timings also compare different output scopes: layout-only specs and React implementations that sometimes add charts or behaviour.
