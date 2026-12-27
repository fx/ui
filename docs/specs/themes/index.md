# UI themes

## Overview

**Proposed, unimplemented.** A page chooses a visual theme and a colour mode independently.
The same markup, data and interactions work across all four combinations, including
overlays, composed patterns, charts and Markdown.

## Background

Version 2.6.0 ships one set of [design tokens](../../tokens.md) with light and dark
values. The package and browser modules already have different ways to choose the
mode. The theme adds a choice of surface treatment, geometry and emphasis to both.

## Requirements

### Theme selection

The library MUST use the exact value of `data-fx-theme` on `<html>` in both distributions.
The only names are `webtui` (default) and `flat`. Missing, empty or unrecognised values
including `panels` resolve to `webtui`. A descendant attribute has no effect.

| Root attribute | Light | Dark |
| --- | --- | --- |
| Omitted or `webtui` | Dark frames and ink on paper | Light frames and ink on charcoal |
| `flat` | Cool grey page, white panels, deep blue action | Layered slate surfaces, ice blue action |

A change to either axis MUST take effect on mounted content, including open portals,
without resetting the other axis, focus, selection, form values or open state.
Hosts own preferences and persistence. Neither a provider nor a script is required
for a fixed choice at first paint.

#### Scenario: Switch while editing

**GIVEN** a dark page with no attribute and a focused field in an open dialog,
**WHEN** the host sets `data-fx-theme="flat"`, **THEN** the frame becomes a filled
surface in dark mode and the field retains its value and caret. **WHEN** the host
removes the attribute or sets `panels`, **THEN** the dark frame returns.

### Mode and host overrides

Each theme MUST follow the existing mode and override contracts.

| Distribution | Mode selection |
| --- | --- |
| Package | Light by default, dark with `.dark` on the root. The host sets matching native `color-scheme`. |
| Browser modules | Effective `color-scheme` where drawn, light by default. A class alone has no effect in browsers supporting `light-dark()`. |
| Browser modules without `light-dark()` | Light unless in a `.dark` scope. Browser canvas variables have no effect. |

The [browser rules](../../browser-modules.md#colour-scheme) for nested schemes,
inherited text and portal placement still apply. Later consumer token overrides
on `:root` or `.dark` win over library defaults, including explicit theme selections.
Otherwise [host roles](../../tokens.md#host-theme) supply mapped values, with the
chosen theme and mode filling gaps. Browser canvas overrides take precedence over
role fallback for page colours. Fixed host colours stay fixed. The host is responsible
for pairing overrides across modes, including the surfaces behind its text.

#### Scenario: Follow the host

**GIVEN** flat with a custom card colour and host chrome, **WHEN** the package host
adds `.dark` or the browser host changes the page scheme to dark, **THEN** both
overrides survive while unbound colours switch. Removing the overrides reveals the
flat dark defaults.

**GIVEN** a modern browser page in light webtui with a dark subsection, **WHEN** a
control there opens a menu in the light body, **THEN** the control uses dark tokens
and the menu uses light webtui. Moving the whole page to dark updates both.

### Visual language

The built-in styles MUST distinguish the themes by structure as well as colour.

| Surface or state | webtui | flat |
| --- | --- | --- |
| Panels, sections, board lanes and code blocks | Square, thin quiet frames on the page ground | Small radii (3–4px), filled panels and distinct inset surfaces without decorative frames |
| Titles | Set short titles into the top rule of framed groups and dialogs | In flow, inside the surface |
| Fields and secondary actions | Stronger control lines, square edges | Filled wells, with a clear edge when the fill alone is insufficient |
| Menu, dialog, sheet and toast | Strong single frame | Raised tone with a single edge |
| Current navigation, active tab, pressed toggle, selected row and highlighted option | Solid inverse bar including readable icons and secondary text | Tonal highlight with a persistent mark for selection or current position |
| Primary action and focus | Neutral ink | Blue accent |
| Switch, slider and progress | Rectangular blocks | Soft corners and accent fill |
| Status labels and messages | Emphasis in text on neutral ground | Tinted surface and contrasting text |

Webtui keeps ordinary chrome monochrome. Semantic states, identities and data
visualisations retain their own colours. A title that cannot fit on a frame moves
into the normal flow. Descriptions, icons, actions and accessible names remain intact.

#### Scenario: Compare the same page

**GIVEN** a section with a titled card, selected table row and open menu, **WHEN**
switching from webtui to flat in either mode, **THEN** the inset title, inverse row
and square menu give way to an in-flow heading, marked row and edged floating
surface. At 200% text zoom a long heading wraps clear of its actions.

### Density and grouping

Both themes SHOULD use 13px text on an 18px line, 28px single-line controls and
rows, and 12px panel insets at default text size. These are compact defaults.
Explicit sizes, text enlargement and wrapping take priority. On coarse pointers
default buttons, fields and list choices MUST offer at least 40px of target height.

Library chrome uses solid surfaces, tracks, placeholders and hover states without
decorative shadows or gradients. Disabled dimming and modal scrims remain possible.
Tables separate rows instead of columns. Log and command labels preserve supplied
case. A disclosure shows direction and keeps expanded content in the same group.
Clamped content retains a visible indication that more is available.

#### Scenario: Touch and keyboard

**GIVEN** a compact table with a disclosure and filter, **WHEN** viewed with a
coarse pointer, **THEN** the filter and list choices grow to touch height.
**WHEN** the disclosure opens from the keyboard, **THEN** its indicator turns and
the content expands in place without clipping enlarged text.

### Anchored lists

By default, a text trigger and its menu, popper select or combobox list MUST
align at logical start, match widths and share one outer edge without a gap or
double seam when they fit. The joined edge follows the actual opening side.
Explicit positioning, item alignment, viewport fit and readable choices take
priority. An icon trigger, submenu or shifted list can open independently with a
complete outline. Popovers remain separate.

Multi-select options MUST show both empty and checked boxes while keeping one
accessible option and one action per choice. Highlight and selection are independent.

#### Scenario: Open near a boundary

**GIVEN** a right-to-left page with room above a text trigger, **WHEN** its list
flips above, **THEN** the right edges align and the seam moves to the top of the
trigger. **WHEN** the viewport forces a shift, **THEN** the list has a complete
boundary and all choices remain reachable by scrolling.

**GIVEN** a highlighted unchecked option, **WHEN** selected by keyboard, **THEN**
its box gains a check and the option reports selection without a second tab stop.

### Focus and contrast

In every built-in combination the library MUST provide at least 4.5:1 contrast
for normal text (including placeholders and muted labels), 3:1 for large text,
and 3:1 against adjacent colours for essential control boundaries, focus indicators
and meaningful graphics. Measure on the actual surface, including hover, inverse
and selected states. Decorative lines and inactive controls are exempt.
See [WCAG 2.2, contrast](https://www.w3.org/TR/WCAG22/#contrast-minimum) and
[non-text contrast](https://www.w3.org/TR/WCAG22/#non-text-contrast).

Focused fields emphasise their own edge. Keyboard focus on actions and links
uses a fine outline. Opening a list avoids a redundant popup ring only when focus
is still apparent. Forced colours retain a visible system outline. Focus never
obscures an error or relies on detecting a previous keystroke.

#### Scenario: Recover from an error

**GIVEN** an invalid field, **WHEN** focus returns programmatically after submission,
**THEN** focus and the error are both visible. **WHEN** tabbing to the next action
in forced colours, **THEN** its outline is visible on every side.

### Semantic colours

Badges and alerts MUST support the same `success`, `warning`, `info` and
`destructive` variants with overridable text and surface colours. Existing variant
names remain valid. Status meaning survives loss of colour through supplied
labels or icons. Destructive actions retain legible text on their fill.

Chart defaults MUST supply five series colours for each mode, preserve explicit
series overrides and keep labels, legends and tooltips readable. Hosts use labels,
markers or patterns where colour alone would identify a series.

#### Scenario: Inspect status and data

**GIVEN** a warning badge, matching alert and chart with one custom series,
**WHEN** changing mode, **THEN** the warning pair follows the new palette, the
custom series keeps its override, and default marks and tooltip text contrast
with their new surfaces.

## Changelog

| Date | Change | Document |
| --- | --- | --- |
| 2026-12-27 | Proposed document themes and independent colour modes | [0001](../../changes/0001-ui-themes.md) |
