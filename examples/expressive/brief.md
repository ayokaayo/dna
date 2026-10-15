# Instruction-only composition check

Create a research library for a small product team. It should feel editorial and welcoming while keeping the latest contributions easy to scan. Show a featured research journal, a way to start a collection, and a table of contributors with their latest documents. Use Miguel Ferreira and Vinna Garciano as contributors.

Use only the generated DNA catalog, component contracts and code references. No reference screenshots, external images, raw CSS, custom SVG paths or generated artwork. Choose supported coded visuals where they serve the content. Use typography, background colours and UI sketches or diagrams; do not invent logo symbols or scatter loose ornaments. Preserve readable labels and avoid presenting decorative graphics as actual research data or file contents.

Validate the resulting spec. Inspect web and native previews in Zero, Punch and Orbit, light and dark.

`research.json` is the implementing agent’s composition. `consumer-research.json` was composed by a separate fresh-context agent using only the original text brief and generated catalog, with no screenshots or existing example specs. Its first validation passed. After user review, the implementing agent removed its motif/decoration props and switched the cover to wireframe, matching the revised contracts. This is one consumer smoke test, not an independent multi-run benchmark or a measured agent-success rate.

The exact pre-correction [brief](../../docs/reviews/evidence/consumer-original-brief.md) and [original output](../../docs/reviews/evidence/consumer-original.json) are archived for provenance; the original output is intentionally incompatible with the revised ornamental restrictions.
