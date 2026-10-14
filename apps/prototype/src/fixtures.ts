/** Fake data for Meridian, the studio DNA's examples use. Nothing here is fetched. */

export type ChangeKind = "feature" | "fix" | "chore"
export type Change = { id: string; number: number; title: string; kind: ChangeKind; author: string }

export type ReleaseStatus = "draft" | "publishing" | "live" | "superseded" | "rolled-back"
export type Release = { id: string; version: string; status: ReleaseStatus; date: string; author: string; notes?: string; changes: Change[] }

export type RunStatus = "waiting" | "running" | "failed" | "done" | "stopped"
export type Run = { id: string; title: string; status: RunStatus; detail?: string; progress?: { done: number; total: number }; updated?: string; release?: string }

export const ME = "Miguel Ferreira"
export const AGENT = "Release assistant"
export const NEXT_VERSION = "2.5.0"

const change = (number: number, kind: ChangeKind, title: string, author: string): Change => ({ id: `pr-${number}`, number, title, kind, author })

/** Merged since 2.4.1: what the assistant reads to draft the next release. */
export const UNRELEASED: Change[] = [
  change(412, "feature", "Saved filters on the projects list", "Vinna Garciano"),
  change(415, "feature", "Export invoices as CSV", "Norma Torres"),
  change(421, "feature", "Dark mode for the client portal", "Catalin Sendresc"),
  change(409, "fix", "Invoice totals rounded twice in EUR", "Norma Torres"),
  change(410, "fix", "Search lost its query after Back", "Vinna Garciano"),
  change(413, "fix", "Timezone shown as UTC on the activity feed", "Catalin Sendresc"),
  change(416, "fix", "Avatar uploads over 2 MB failed silently", "Vinna Garciano"),
  change(417, "fix", "Keyboard focus lost after closing a dialog", "Catalin Sendresc"),
  change(418, "fix", "Duplicate emails on project invites", "Norma Torres"),
  change(419, "fix", "Chart labels overlapped on phones", "Vinna Garciano"),
  change(422, "fix", "Session expired without a warning", "Catalin Sendresc"),
  change(411, "chore", "Upgrade React Aria to 1.21", "Catalin Sendresc"),
  change(414, "chore", "Remove the legacy billing endpoint", "Norma Torres"),
  change(420, "chore", "Faster CI with cached installs", "Vinna Garciano"),
]

/** The notes the assistant drafts from UNRELEASED. */
export const DRAFT_NOTES = `## Meridian ${NEXT_VERSION}

### New
- **Saved filters** on the projects list, so a view you use every day is one click away (#412).
- **Export invoices as CSV** for your accountant or spreadsheet (#415).
- **Dark mode** for the client portal (#421).

### Fixed
- Invoice totals in EUR were rounded twice (#409).
- Search keeps its query when you go back (#410).
- The activity feed shows times in your timezone, not UTC (#413).
- Avatar uploads over 2 MB now say why they failed (#416).
- Focus returns where it was after a dialog closes (#417).
- Project invites send one email, not two (#418).
- Chart labels no longer overlap on phones (#419).
- You get a warning before your session expires (#422).

_Also: React Aria 1.21, the legacy billing endpoint removed, faster CI._`

export const RELEASES: Release[] = [
  {
    id: "2.4.1",
    version: "2.4.1",
    status: "live",
    date: "8 Oct",
    author: "Norma Torres",
    notes: "## Meridian 2.4.1\n\n### Fixed\n- Payments page failed to load for teams with more than 50 invoices.\n- Restored the 2.3 export menu that 2.4.0 hid.",
    changes: [change(405, "fix", "Payments page failed with 50+ invoices", "Norma Torres"), change(406, "fix", "Restore the export menu", "Vinna Garciano")],
  },
  {
    id: "2.4.0",
    version: "2.4.0",
    status: "superseded",
    date: "2 Oct",
    author: "Catalin Sendresc",
    notes: "## Meridian 2.4.0\n\n### New\n- Team roles: owner, editor and viewer.\n- Bulk archive on the projects list.",
    changes: [change(390, "feature", "Team roles", "Catalin Sendresc"), change(396, "feature", "Bulk archive projects", "Vinna Garciano"), change(399, "chore", "Move exports into the More menu", "Norma Torres")],
  },
  {
    id: "2.3.2",
    version: "2.3.2",
    status: "rolled-back",
    date: "24 Sep",
    author: "Vinna Garciano",
    notes: "## Meridian 2.3.2\n\nRolled back the same day: the new PDF renderer timed out on large invoices.",
    changes: [change(381, "chore", "New PDF renderer", "Vinna Garciano")],
  },
  {
    id: "2.3.1",
    version: "2.3.1",
    status: "superseded",
    date: "17 Sep",
    author: "Norma Torres",
    notes: "## Meridian 2.3.1\n\n### Fixed\n- Login loop on Safari 18.",
    changes: [change(377, "fix", "Login loop on Safari 18", "Norma Torres")],
  },
]

/** Runs that happened before the pilot starts, so the inbox isn't empty. */
export const PAST_RUNS: Run[] = [
  { id: "watch-2.4.1", title: "Watch error rates after 2.4.1", status: "done", detail: "No change in errors over 24 hours", updated: "6d ago", release: "2.4.1" },
  { id: "translate-2.4.1", title: "Translate the 2.4.1 notes to Portuguese", status: "failed", detail: "Couldn't reach the translation service", updated: "6d ago", release: "2.4.1" },
]

export const STATUS_BADGE: Record<ReleaseStatus, { label: string; tone: "neutral" | "info" | "warning" | "success" | "danger" }> = {
  draft: { label: "Draft", tone: "info" },
  publishing: { label: "Publishing", tone: "warning" },
  live: { label: "Live", tone: "success" },
  superseded: { label: "Superseded", tone: "neutral" },
  "rolled-back": { label: "Rolled back", tone: "danger" },
}
