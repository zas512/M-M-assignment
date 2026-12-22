---
name: Ledger Review
description: A ruled evidence ledger for comparing résumés and checking their sources.
colors:
  accent: "#24553f"
  accent-dark: "#183c2c"
  desk: "#f2f4f1"
  paper: "#fffefa"
  ink: "#182822"
  muted: "#4c6258"
  border: "#d3dad3"
  shade: "#e8eee8"
  caution: "#704b0c"
  danger: "#8c3429"
  on-accent: "#ffffff"
typography:
  display:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 650
    lineHeight: 1.08
    letterSpacing: "-.04em"
  title:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 660
    lineHeight: 1.5
    letterSpacing: "-.018em"
  body:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: ".9375rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: ".8125rem"
    fontWeight: 630
    lineHeight: 1.5
rounded:
  inset: "4px"
  control: "6px"
  tile: "7px"
  panel: "9px"
spacing:
  tight: "4px"
  inline: "8px"
  section: "12px"
  panel: "16px"
  column: "18px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  button-primary-hover:
    backgroundColor: "{colors.accent-dark}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  question-field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "10px"
  paper-panel:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
  status-chip:
    rounded: "{rounded.inset}"
    padding: "2px 6px"
  citation:
    textColor: "{colors.ink}"
    rounded: "{rounded.inset}"
    padding: "7px 8px"
---

# Design System: Ledger Review

## Overview

**Creative North Star: "The Ruled Evidence Ledger"**

Warm paper panels sit on a green-gray desk. Thin rules organize dense comparisons and keep the original résumé excerpt within reach of the score it supports.

**Key Characteristics:**

- Flat, ruled surfaces with compact spacing.
- Spruce for actions, selection, and score emphasis.
- Scan-friendly numbers and text labels for gate outcomes.

## Colors

### Primary

- **Spruce** carries primary actions, active controls, section icons, and totals. **Deep spruce** darkens the primary action on hover.

### Neutral

- **Desk** frames the workspace. **Paper** holds the header, panels, fields, and secondary controls.
- **Ink** carries names, headings, and quotations. **Muted ink** supports metadata and instructions.
- **Border** defines panel edges and dividers. **Sage shade** fills the empty-state icon tile, with related green tints distinguishing selected rows, group headers, uploads, and source excerpts.
- **Caution** and **danger** carry status text on pale amber and red backgrounds, respectively. Danger also identifies answer errors.

**The Spruce Accent Rule.** Use spruce for interaction and key values. Keep amber and red tied to semantic status.

## Typography

Geist provides the full type ramp with a system sans fallback. The workspace title is 2.5rem at weight 650 and drops to 1.78rem on mobile. Panel titles use 1rem at weight 660. Base copy is .9375rem with 1.5 line height. Controls and detail copy typically use .8125rem, while column labels and citation metadata use .72rem.

**The Tabular Numbers Rule.** Use tabular numerals in scoring grids, batch counts, coverage counts, and the evaluation date.

## Layout

The top bar and workspace share a centered 1512px maximum and 40px side gutters. The review grid gives the ranking the main track and reserves at least 310px for the inspector, with an 18px gap. Panels within a column are generally 16px apart.

Side gutters narrow to 28px at 1140px. At 1020px the grid stacks with ranking and file issues before the inspector. At 640px gutters narrow to 16px, the upload actions move into a full-width row, and the table footer shows the scroll hint. The table scrolls within its own container and keeps rank, candidate, and total at its leading edge.

## Elevation & Depth

The interface is flat. Paper, subtle tinted fills, and one-pixel rules establish the hierarchy. The keyboard focus ring is a 2px green outline with a 3px offset, inset on the scrollable table. Control background and border changes ease over 160ms. Reduced motion turns off those transitions.

## Shapes

Panels and the upload strip share a 9px radius. Controls use 6px corners, icon tiles and scope controls use 7px, and chips and citation boxes use 4px. The upload strip uses a dashed boundary to signal the drop target, with a greener fill and spruce border during drag.

## Components

### Buttons

Primary commands use spruce with white labels. Secondary commands use paper, ink, and a muted border that strengthens on hover. Standard buttons have a 40px minimum height and compact file retries have a 34px minimum height. Disabled buttons use reduced opacity. Inline examples use spruce text and underline on hover.

### Fields and switches

Paper fields use a fine border that darkens on hover and a visible keyboard outline. The Evidence and Questions switch communicates the active panel with spruce text and an underline. The question scope control uses a paper inset against a pale green track with a stronger label on the pressed option.

### Ranking table

Fine horizontal rules separate rows. Tinted header bands mark gate groups and a pale green fill marks the selected row. Total scores use heavier spruce text. Compact status chips pair semantic fills with explicit words such as Met, Unverified, or Documented mismatch.

### Evidence and file issues

Candidate evidence uses ruled disclosure rows. Within an open row, a lightly tinted citation box pairs the source filename, section, and page with the quoted excerpt. File issues use their own paper panel with the filename, explanation, and retry action when available.

## Do's and Don'ts

### Do:

- **Do** keep rank, candidate, and total at the leading edge of the comparison.
- **Do** pair outcome colors with readable status text.

### Don't:

- **Don't** give secondary actions the solid spruce fill reserved for primary actions.
- **Don't** add shadows to separate ruled paper panels.
