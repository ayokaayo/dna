# Studio harmonisation

Approved direction: preserve the original sidebar-based library layout and integrate Home, Canvas and Checks. The portal stays Zero; edited themes only affect previews. Home should fit a desktop viewport, with a concise introduction, three meaningful icon shortcuts and the full working screen fitted below. Mobile can scroll normally. Canvas gets a compact toolbar, a fitted preview, fullscreen, and an Assistant / Parameters dock. Manual changes immediately stage validated previews; Apply/Discard remains explicit. Checks is secondary. No decorative brand marks.

Implementation: retain useWorkspace, validation, sandbox and transport. Use the existing Sidebar with component groups only in Library. Restore live component thumbnails and layer navigation; retain contracts and Try in canvas in detail pages. Allow Tabs as AssistantPanel content so the same panel can contain conversation and manual controls on both platforms. Fit previews through bounded, source-checked measurements from the opaque iframe; retain an actual-size option for interaction and phone testing. Fullscreen uses the browser API with an error notice if unavailable, and restores ordinary layout on Escape.

- [x] Shell and Home: persistent conditional sidebar, compact introduction and shortcuts, viewport layout.
- [x] Canvas and dock: compact toolbar, AI/manual tabs, immediate validated theme drafts, explicit apply/discard/compare, import/export/reset in manual dock.
- [x] Preview and library: fitted complete screens, fullscreen, visual catalog with component details.
- [x] Verify: desktop/phone, keyboard navigation, resizing/fullscreen, partial invalid manual input, external edits and undo, proposal persistence, all component routes, sandbox. Claude plan and implementation reviews, update PR33.

Review focus: input focus survives valid edits; incomplete values never stage; AI replies are invalidated by manual changes; fitted screens remain legible and actual-size is available; narrow layouts expose all controls without overflow. Existing visitor changes remain browser-local. Production gate remains the existing blocked Vercel preview.

Completed with Fable plan and implementation review. The user further required Catalog/Elements/Mutations/Reactions and collapsed taxonomy groups; both are included. See `docs/reviews/2026-10-16-studio-harmonisation.md` for review dispositions and final verification. Production publication is still subject to the existing Vercel gate, outside this layout refinement.
