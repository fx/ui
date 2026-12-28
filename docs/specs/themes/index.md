# UI themes

## Overview

A page chooses a visual theme and a colour mode independently.
The same markup, data and interactions work across all four combinations, including
overlays, composed patterns, charts and Markdown.

## Background

The [styling contract](../styling/index.md) covers modes, host values and
precedence. A theme adds surface treatment, geometry and emphasis, in both
distributions. The [token reference](../../tokens.md) lists the values of each theme.

## Requirements

### Theme selection

The library MUST use the exact value of `data-fx-theme` on `<html>` in both distributions.
The only names are `webtui` (default) and `flat`. Missing, empty or unrecognised values
such as `unknown` resolve to `webtui`. A descendant attribute has no effect.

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
removes the attribute or sets `unknown`, **THEN** the dark frame returns.

### Mode and host overrides

Both themes MUST preserve the [mode and host contracts](../styling/index.md#package-mode)
when selected explicitly or by default. Theme selection cannot increase the
specificity required for a consumer token override. The host remains responsible
for pairing its own text and surface colours in each mode.

#### Scenario: Follow the host

**GIVEN** flat with a custom card colour and host chrome, **WHEN** the package host
adds `.dark` or the browser host changes the page scheme to dark, **THEN** both
overrides survive while unbound colours switch. Removing the overrides reveals the
flat dark defaults.

**GIVEN** a light flat package page, **WHEN** a section gets `.dark`, **THEN**
the section uses flat dark values, its siblings stay flat light and a dialog
portalled to the light body uses flat light.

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
| Current navigation, active tab, pressed toggle, selected row and highlighted option | Solid inverse bar including readable icons and secondary text | Tonal highlight, with a line around the highlighted option and a persistent mark for selection or current position |
| Primary action and focus | Neutral ink | Blue accent |
| Switch, slider and progress | Rectangular blocks | Soft corners and accent fill |
| Status labels and messages | Emphasis in text on neutral ground | Tinted surface and contrasting text |

Webtui keeps ordinary chrome monochrome. Semantic states, identities and data
visualisations retain their own colours. A title stands in the normal flow until a
measurement in the browser shows that it fits on the frame, and returns when it no
longer does. It stays in the flow if the panel or something around it would cut it
off, if a clamp hides lines of it, and if the panel has no opaque fill or the header
has a colour of its own. A sheet has its title on the frame only at
the bottom of the screen. Descriptions, icons, actions and accessible names remain
intact. In flat, a panel in a panel has another tone, and one inside that a quiet
edge, as there is no third tone. A lane of a board keeps its own tone there, on which its
cards show. In webtui, its count is on the frame together with its title.

Webtui inverse bars MUST use a dedicated fill and foreground pair. Where the
foreground can be derived, a host's `--tx-cursor` supplies the bar and the more
legible of black and white supplies its ink. Otherwise keep the built-in pair.
Text, shortcuts, icons, checks and destructive labels on the bar use that ink
in place of ordinary host text roles. Preserve meaning through labels or marks.

A highlighted or selected bar carries texts, icons, badges and controls. Cards, alerts
and other surfaces of their own, and sections in another colour mode, belong outside
a bar.

#### Scenario: Highlight a host-styled row

**GIVEN** dark webtui with host cursor and content both set to `#d4d4d4` and
support for derived ink, **WHEN** a destructive option is highlighted, **THEN**
its label and shortcut turn black on the light bar. Moving away restores the
ordinary roles.

#### Scenario: Compare the same page

**GIVEN** a section with a titled card, selected table row and open menu, **WHEN**
switching from webtui to flat in either mode, **THEN** the inset title, inverse row
and square menu give way to an in-flow heading, marked row and edged floating
surface. At 200% text zoom a long heading wraps clear of its actions.

### Density and grouping

Both themes SHOULD use 13px text on an 18px line, 28px single-line controls and
rows, and 12px panel insets at default text size. On fine pointers the nominal
outer heights for buttons, toggles and single-line fields (including triggers)
are 24px for `xs`, 28px for `sm` and default, and 32px for `lg` where offered.
Icon buttons are square at the corresponding size. On coarse pointers all built-in
sizes of these controls and all list choices MUST offer at least 40px of target
height, including compact variants. Allow growth for wrapping and text enlargement.
Caller CSS sizing overrides take precedence over library sizing in both cases. The
padding stays, so a caller that sets a height below it overrides the padding too.

Library chrome uses solid surfaces, tracks and placeholders without decorative
shadows or gradients. Filled actions let a little of what is behind them through on
hover. Disabled dimming and modal scrims remain possible. Tables separate rows
instead of columns. Log and command labels preserve supplied case. A disclosure
keeps expanded content in the same group and shows its direction with a chevron,
unless its trigger has an icon of its own or turns the chevron off. Clamped content
ends at a dashed line while more is available.

#### Scenario: Touch and keyboard

**GIVEN** a compact table with a disclosure and an `xs` combobox filter, **WHEN** viewed with a
coarse pointer, **THEN** the filter and list choices grow to touch height.
**WHEN** the disclosure opens from the keyboard, **THEN** its indicator turns and
the content expands in place without clipping enlarged text.

### Anchored lists

By default, a text trigger and its menu, popper select or combobox list MUST
align at logical start and share one outer edge without a gap or double seam when
they fit. The list is as wide as its trigger, or wider for longer choices, up to
24rem. The joined edge follows the actual opening side.
Select's explicit side, alignment and item-aligned placement take precedence
over the joined default. Viewport fit and readable choices take priority for
every list. A list at an icon trigger, a submenu, a shifted list and one that the
caller makes narrower than its trigger open apart, with a complete outline. Popovers
remain separate.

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

Outside inverse bars, success, warning and destructive status text follows
`--tx-positive`, `--tx-caution` and `--tx-danger` respectively. No host role
denotes information, so info text keeps its theme value. Status surfaces remain
theme colours. Hosts supplying text check it against the documented surface
in each mode and override the surface token too if needed to reach 4.5:1.

Chart defaults MUST supply five series colours for each mode, preserve explicit
series overrides and keep labels, legends and tooltips readable. An axis, grid line,
label, dot, bar background, tooltip cursor or pie edge in exactly the default colour
of Recharts counts as one without a colour. A chart text without a colour MUST
have that of the theme with every supported version of Recharts.
Hosts use labels, markers or patterns where colour alone would identify a series.

#### Scenario: Inspect status and data

**GIVEN** a host supplying only `--tx-positive`, **WHEN** rendering all four
statuses, **THEN** only success text takes the host colour and the theme still
supplies all four surfaces.

**GIVEN** a warning badge, matching alert and chart with one custom series,
**WHEN** changing mode, **THEN** the warning pair follows the new palette, the
custom series keeps its override, and default marks and tooltip text contrast
with their new surfaces.

## Changelog

| Date | Change | Document |
| --- | --- | --- |
| 2026-12-27 | Proposed document themes and independent colour modes | [0001](../../changes/0001-ui-themes.md) |
| 2026-12-28 | Shipped both themes, and corrected what the implementation does otherwise | [0001](../../changes/0001-ui-themes.md) |
| 2026-12-28 | Required the theme's colour for chart texts with every supported version of Recharts | — |
