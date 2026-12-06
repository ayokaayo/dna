import { compileLive, ThemeParams } from "@dna/tokens/studio"
import parameters from "./portfolio.theme.json"

// The folio's sage accent (folio/app/globals.css). This brands the portal only;
// saved workspaces and the Zero reference samples retain their own theme.
export const portfolioTheme = ThemeParams.parse(parameters)
export const portfolioCss = compileLive(portfolioTheme, "portfolio").css
