# DNA — Branch Open liquid pack

This pack replaces the previous two-lobe assets using the same filenames.

- DNA.svg: approved three-lobe static logo.
- logo.svg: the same static logo for page use.
- favicon.svg: static logo on a sharp ivory square.
- dna-signature-animated.svg: compact liquid motion; 11-second loop.
- dna-loading-animated.svg: faster liquid motion; 2.4-second loop, slightly fuller at small sizes.

The upper lobe is separate in the static logo. The lower pair stays connected.
Logo and animation backgrounds are transparent. Both animations use the static logo when reduced motion is enabled.
The SVGs are self-contained and need no JavaScript. Use them directly as image sources.
The default colour is deep green. Inline SVG can override the root color attribute; external images cannot inherit page text colour.

Web references:

- /img/brand/logo.svg
- /img/brand/favicon.svg
- /img/brand/dna-signature-animated.svg
- /img/brand/dna-loading-animated.svg

Give loading states a text label such as “Thinking” or “Loading”. Hide the image from assistive technology when the text already describes the state.

Replacing assets does not replace inline logo paths in application components. These files are saved locally, not deployed.
