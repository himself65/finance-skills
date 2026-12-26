# generative-ui

Guidelines and a page shell for interactive HTML/SVG visuals that work both in Claude's built-in `show_widget` renderer and as standalone HTML files (Codex, Claude Code in a terminal).

## What it does

Where the host has a `read_me` tool, the skill calls it and follows it, because that contract changes (variable names, CDN allowlist). Elsewhere it supplies a dated snapshot of the same tokens. Covers:

- **Charts** — Chart.js line, bar, area charts with interactive controls
- **Diagrams** — SVG flowcharts, structural diagrams, illustrative diagrams
- **Dashboards** — metric cards, comparison grids, data displays
- **Interactive explainers** — sliders, toggles, live-updating calculations
- **Design tokens** — CSS variables, color palette (light/dark), typography, spacing

## Key design principles

- **Seamless** — widgets blend with the host UI
- **Flat** — no gradients, shadows, or decorative effects
- **Compact** — show the essential inline, explain in text
- **Dark mode mandatory** — all colors work in both light and dark mode via CSS variables

## Triggers

- "show me", "visualize", "draw", "chart", "dashboard"
- "diagram", "flowchart", "widget", "interactive", "mockup"
- "explain how X works" (with visual), "illustrate"
- Any request for visual/interactive output beyond plain text or markdown

## Platform

Works on **Claude.ai** and the Claude desktop app with the built-in `show_widget` tool, and **OpenAI Codex** with an available visualization tool or a standalone HTML file. Standalone output includes its own styles and chart dependencies; chat-only `sendPrompt` actions are omitted when no bridge is available.

## Setup

```bash
# Choose finance-ui-tools when prompted.
npx plugins add himself65/finance-skills

# Or install just this skill
npx skills add himself65/finance-skills --skill generative-ui
```

See the [main README](../../../../README.md) for more installation options.

## Reference files

- `assets/standalone.html` — Page shell defining the host's CSS variables, SVG classes, and arrow marker for light and dark mode
- `references/design_system.md` — Complete color palette, CSS variables, UI component patterns, metric cards, layout rules
- `references/svg_and_diagrams.md` — SVG viewBox setup, font calibration, pre-built classes, diagram patterns with examples
- `references/chart_js.md` — Chart.js configuration, script load ordering, canvas sizing, legend patterns, dashboard layout
