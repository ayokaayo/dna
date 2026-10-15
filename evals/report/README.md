# Visual evidence report

Build the reviewed 2026-10-15 Codex batch as one HTML file:

```sh
node --import tsx evals/report/build.mjs
```

The builder reads the committed summary and visual review plus all 70 original PNGs from the local `evals/runs/2026-10-15-codex/` archive. That archive is required and is not committed. It validates the report's DNA layout and writes:

- `evals/runs/2026-10-15-codex/report/index.html`: portable report with all screenshots embedded, light/dark/phone comparisons, conclusions, limitations and next steps.
- `evals/runs/2026-10-15-codex/report/report.screen.json`: the validated layout.

Open the HTML directly, or serve it locally:

```sh
python3 -m http.server 4300 --bind 127.0.0.1 --directory evals/runs/2026-10-15-codex/report
```

Then open http://127.0.0.1:4300. The report's tabs work in the browser; image links open the unchanged screenshots at full size. DNA currently has no image contract, so a document-only enhancement adds previews to the spec's evidence links. The report uses existing DNA styles and does not change the library or benchmark outputs.

This is an editorial report for this reviewed batch, not a generic score dashboard. Update its conclusions and visual observations before adapting it to a different experiment.
