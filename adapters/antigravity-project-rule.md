---
trigger: always_on
description: "Every UI in this project must follow the NULL design language."
---

# UI style: NULL (industrial / ops-console)

All UI work in this project (HTML, CSS, components, screens) follows the NULL design
language, vendored at `design/null-design/`. Before writing or changing any interface:

1. Read `design/null-design/DESIGN.md` (the contract) and pick the profile:
   Console (dense tool, toolbar-first) or App (sidebar + page header, forms, tables).
2. Use only the variables from `design/null-design/tokens.css`; author seed colours only,
   never hard-code a derived colour. Reuse component CSS from `reference.html`.
3. Font sizes only from the 7-step scale (`--fs-xs` … `--fs-3xl`); caps only for eyebrows
   and table headers; buttons in sentence case.
4. One accent per theme; green/amber/red only for status, always with a word.
5. One stroke icon set (Lucide, stroke 1.75). Fonts self-hosted from `fonts/`, never a CDN.
6. No gradients, glows, blur panels, pill shapes or emoji; corner radius at most 6px.
7. Text, muted, accent and status colours reach 4.5:1 in every theme
   (check with `scripts/check-contrast.py` from the null-design repo).
8. In UI text and prose write "and" ("và" in Vietnamese), not `&`, and use no em dash (`—`) or
   `--` as punctuation. Exceptions: names like R&D, code, and a lone `—` in an empty table cell.
9. Visible explanation is one short line at most; put anything longer behind an `(i)` info popover.
   Errors, warnings, destructive consequences, required formats and limits stay visible.
10. Plain, specific wording: no sales language ("seamless", "powerful"), chat phrases ("Let's get
    started") or stock AI words. See `DESIGN.md` §10.
11. On desktop, no browser-drawn select, date or time popups, checkboxes, radios, sliders or number
    spinners: use `reference.html` sections 5 and 6 with `controls.js`.
12. Finish with the checklist in `DESIGN.md` §13.
