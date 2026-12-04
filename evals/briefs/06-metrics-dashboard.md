# Analytics dashboard

Product: Kaayo's analytics for a web product. This is the overview a product manager opens every morning.

Show:
- A header with the title, a date-range select (Last 7 days selected) and an action to export.
- Four metrics with their change against the previous period: visitors (48.2 k, up 12%), sign-ups (1,204, up 3%), conversion (2.5%, down 0.3 points), churn (1.1%, down 0.2 points, which is good news).
- A table of the top ten pages: path, visitors, sign-ups, conversion, trend (up, down or flat).
- A section of recent alerts: two alerts (one warning about an error-rate spike, one informational about a finished A/B test), each with a time and a dismiss action.
- The empty state the alerts section shows when there are none, as a second state of the same section.
- Loading placeholders for the metrics, as the state shown before data arrives.
