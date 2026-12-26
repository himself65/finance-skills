---
name: generative-ui
description: >
  Design system and templates for interactive HTML/SVG visuals in Claude and Codex,
  using an available inline renderer or a standalone HTML file.
  Use this skill whenever the user wants visual or interactive output rather than
  plain text or markdown: charts and dashboards, diagrams, flowcharts and
  architecture drawings, mockups, comparison grids, illustrations, interactive
  explainers ("explain how X works" with a visual), or tools with sliders, toggles,
  and live-updating displays — including financial data shown visually and requests
  phrased as "show me", "visualize", "draw", or "chart this".
---

# Generative UI Skill

Builds an interactive HTML or SVG visual and gets it in front of the user, either through the host's inline renderer or as a standalone HTML file.

---

## Step 1: Choose the Render Path

Check which tools this session exposes.

| Available | What to do |
|---|---|
| `show_widget` with `read_me` (Claude.ai, Claude desktop app; the server prefix varies) | Call `read_me` first with the closest modules: `chart`, `diagram`, `interactive`, `mockup`, `art`. Follow what it returns. It is the live contract, and wherever it differs from this skill, it wins |
| Another inline visualization tool | Use its documented interface; apply Step 3 where it does not conflict |
| Neither (Codex, Claude Code in a terminal) | Copy `assets/standalone.html`, put the widget in place of the `WIDGET` comment, save it in the workspace, open it in a browser when one is available to confirm it draws, and return a clickable file link |

The standalone file defines the host's CSS variables, SVG classes, and `#arrow` marker for light and dark mode, so the same fragment works in both places. It has no chat bridge: leave out `sendPrompt` calls and buttons that depend on it, and keep sliders and calculations. It also has no Tabler icon font.

Do not call a tool the session does not list.

---

## Step 2: Pick the Visual Type

Route on the **verb**, not the noun. The same subject needs a different visual depending on what was asked:

| User says | Type | Format | Reference |
|---|---|---|---|
| "how does X work" | Illustrative diagram, interactive if the real thing has a control | SVG or HTML | `svg_and_diagrams.md` |
| "X architecture" | Structural diagram | SVG | `svg_and_diagrams.md` |
| "what are the steps" | Flowchart | SVG | `svg_and_diagrams.md` |
| "draw the database schema" | ERD with mermaid.js | HTML | `chart_js.md` |
| "explain compound interest" | Interactive explainer with sliders | HTML | `design_system.md`, `chart_js.md` |
| "compare these options" | Comparison grid | HTML | `design_system.md` |
| "show revenue chart" | Chart.js chart | HTML | `chart_js.md` |
| "create a contact card" | Data record | HTML | `design_system.md` |

Without `read_me`, read the listed file under `references/` before building.

For an options payoff chart, use the `options-payoff` skill if it is installed: it ships a tested pricing engine.

---

## Step 3: Build the Widget

These hold on every render path:

- Write a content fragment in the order `<style>`, HTML, `<script>`. Inline renderers stream it, so styles must precede the elements they target and scripts come last. No `<!DOCTYPE>`, `<html>`, `<head>`, or `<body>` in the fragment.
- Keep explanations in your response and only the visual in the widget.
- Keep it flat: no gradients, shadows, or glow; transparent outer background; two font weights (400 and 500); sentence case; nothing under 11px. Skip generic "AI design" defaults such as cream panels, italic accent words, numbered "01 / 02" labels, and pill buttons.
- Every color must work in light and dark mode. Use CSS variables in HTML and the `c-{ramp}` classes in SVG. Canvas cannot read CSS variables, so give Chart.js hex values.
- No `position: fixed`, nested scrolling, tabs, or content hidden at load: the inline frame sizes itself to in-flow content.
- Round every displayed number with `toFixed`, `Math.round`, or `Intl.NumberFormat`, and put the sign before the currency symbol (`-$5M`).
- Label every control (`<label for>`), and give `<canvas>` and `<svg>` `role="img"` with a text description.
- Load libraries with a pinned version from `cdnjs.cloudflare.com`, `cdn.jsdelivr.net`, or `unpkg.com`. The Claude host blocks other script origins without an error message (it also allows `fonts.googleapis.com` and `fonts.gstatic.com` for fonts). As of 2026-12-26 `esm.sh` is not on that list.
- Plot only data the user supplied or that you fetched. If any points are simulated, say so in the widget itself.

`show_widget` takes `title` (a snake_case identifier) and `widget_code` (the fragment, or raw SVG starting with `<svg`). There, `sendPrompt(text)` places text in the user's message box on click, and the user sends it.

---

## Step 4: Respond to the User

After rendering, briefly say what the visual shows, which controls do what, and one insight from the data. For a standalone file, lead with the link and mention that charts need network access to load their library.

---

## Reference Files

- `assets/standalone.html` — page shell with the host's variables, SVG classes, and arrow marker
- `references/design_system.md` — color ramps, CSS variables, component patterns, metric cards
- `references/svg_and_diagrams.md` — viewBox math, font calibration, SVG classes, diagram patterns
- `references/chart_js.md` — Chart.js setup, series colors, sizing, legends, dashboard layout, mermaid ERDs
