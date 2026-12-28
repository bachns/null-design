# Changelog

Versions follow [Semantic Versioning](https://semver.org/). A change to a seed colour or a derived
formula changes what users see, so it is at least a minor version.

## 2.5.0 · 2026-12-28

- New `controls.js` (no dependencies) upgrades plain HTML inputs to NULL panels, because CSS cannot
  restyle browser popups. Touch devices keep the system pickers for select, date, month and time.
- Select: one pattern everywhere, including the Console toolbar, which used a native `<select>`.
- Date picker, month picker and linked date range. Names and date order follow the page language. The
  old rule asked for a bare `<input type="date">`.
- New specs: checkbox (with partly selected), radio, range, number field, combobox, time, textarea with
  counter, password, units and prefixes, API key, tag input, one-time code, read-only and disabled
  fields, required and optional marks.
- `tokens.css`: autofilled fields keep the theme instead of the browser's own fill.
- Text in single-line fields and text areas starts 10px from the frame (some were 12px).

## 2.4.0 · 2026-12-27

Design review fixes. Two derived formulas change, so the look shifts slightly.

- Status text on its own tint now reaches 4.5:1 in all 20 themes (was as low as 3.76:1). Tints are
  opaque and use one recipe: `--tint-fill` 10% over the new `--tint-base`. If you copied component
  CSS, replace `transparent` or `var(--surface)` in tint fills with `var(--tint-base)`.
- New `--muted-strong` for muted text on `--btn` (hovered rows, count badges).
- Derived colours resolve on nested `[data-theme]` elements, so a preview of another theme is correct.
- Controls inherit the product font instead of the browser default; `<b>` and `<strong>` use weight 600;
  placeholders use `--muted`.
- App profile icon buttons are 34px on phones; small glyph buttons have at least a 24px hit area.
- Unchecked checkboxes have a visible `--muted` border. Tooltips also open on keyboard focus.
- Specimen: toolbar controls wrap on phones instead of being cut off, off-scale font sizes removed,
  form labels tied to their inputs, legend and bookmark added to the question palette.
- `scripts/check-contrast.py` also checks tints and `--muted-strong`.

## 2.3.1 · 2026-12-27

- Plain wording: no sales language, chat phrases or stock AI words, with English and Vietnamese
  examples. Longer text goes through the `humanizer` skill when it is available.
- Explanations: one short visible line at most; longer text goes behind an `(i)` info popover.
  Errors, warnings, destructive consequences, required formats and limits stay visible.
- Copy rules: write "and", not `&`; no em dash or `--` as punctuation. Exceptions are listed in
  `DESIGN.md` §10. The skill's own files now follow both rules.

## 2.3.0 · 2026-12-27

**Renamed from LOTA to NULL. Update these when you upgrade from 2.2.0:**

- The skill, plugin and repository are now `null-design` (was `lota-design`). Reinstall the plugin
  under the new name.
- Theme ids: `lota` → `null`, `lota-graphite` → `null-graphite`, `lota-paper` → `null-paper`.
  The old ids are not kept as aliases, so change any `data-theme="lota-…"`.
- Keyframes: `lota-blink`, `lota-pulse` and `lota-scroll-edges` now start with `null-`.

Added:

- Segmented control, for 2 to 4 exclusive options.
- Toolbar controls on one shared height: search, icon-prefixed select and icon-button group.
- Table toolbar with search and segmented filters; row actions.
- Pipeline rail for multi-step workflows, with a stage inspector and compact modes.
- Slide-over detail drawer, key-value grid, status-ruled detail card and copyable value bar.
- Check pills, contextual info popover, custom select popover and dependent switch groups.
- File-selected state for the upload field.
- App shell: collapsible sidebar, breadcrumb, nav count badges and theme swatches.
- `[data-theme="null"]` is listed explicitly in `tokens.css`, so a nested preview of the default
  theme is correct while another theme is active on the page.

No seed colour or derived formula changed.

## 2.2.0 · 2026-12-10

- The default theme `null` now uses the Night Owl colours: canvas `#011627`, text `#d6deeb`,
  accent `#82aaff`, status `#22da6e` / `#addb67` / `#f65a56`. The old warm default moves to the
  new id `null-graphite`. `night-owl` is no longer a separate theme; `data-theme="night-owl"`
  still works and falls back to the default.

## 2.1.0 · 2026-12-10

First public release.

- Accent kept at least ΔE 25 from every status colour. The warning colour in NULL Graphite and
  NULL Paper moves from amber to yellow ochre.
- Every theme measured: text, muted text, accent and status colours reach 4.5:1 on panel, surface
  and canvas. Per-theme `--muted` overrides where needed. `scripts/check-contrast.py` runs in CI.
- Lighter tints: `--tint-fill` 9%, `--tint-line` 38%; `--accent-wash` 7% (6% on light themes).
- One 7-step type scale (`--fs-xs` … `--fs-3xl`) with role aliases; caps only for eyebrows and
  table headers (`--ls-caps`).
- One stroke icon set (Lucide, `--icon-stroke: 1.75`).
- Status chips in sentence case without a border; roles and categories as neutral tags.
- Scroll-edge fade (`.scroll-edges`) for dialogs and long lists; skeleton loading (`.skeleton`).
- New component specs: tabs, toast, tooltip, switch, progress, countdown, upload, date field,
  chart palette (`--chart-1` … `--chart-5`).
- Specimen fits a 390px phone without horizontal scroll.
- New light theme `light-owl` (from Light Owl): canvas `#f0f0f0`, panel ≈ `#fbfbfb`, accent `#3561bf`.
- Adapters for Cursor, GitHub Copilot, Codex (`AGENTS.md`), Gemini CLI and Antigravity; packaged
  as a Claude Code plugin.

## 2.0.0

- Two density profiles (Console, App) on one token set; Inter as an alternative sans.
- Three light themes (`null-paper`, `github-light`, `dracula-light`).

## 1.0.0

- Extracted from the real-time log-tail monitor (now NULL): seed colours, derived surfaces, IBM Plex, 16 dark themes.
