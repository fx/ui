# Controls and selection

## Overview

The core entry includes labelled inputs, actions and compound selection controls.
Owners of controlled values supply the next value after a change request.

## Requirements

### Labels and interaction

Inputs and textareas MUST expose their native names, labels and disabled state. A button renders a button by default. A caller substituting a non-button element supplies `nativeButton={false}`. A collapsible trigger controls the visibility of its panel and exposes expansion. It draws a chevron unless it contains an SVG of its own; `indicator` decides either way.

#### Scenario: Label a field

**GIVEN** a label associated by ID, **WHEN** the user clicks the label, **THEN** the enabled text input takes focus.

### Checked and pressed states

Checkboxes and switches MUST report boolean checked changes. A checkbox shows `indeterminate` ahead of its checked state. Toggles expose pressed state. A toggle group uses an array, permits clearing the last choice and allows simultaneous choices only with `multiple`. Arrow keys move along its orientation.

#### Scenario: Clear a choice

**GIVEN** a single-selection group with `["bold"]` pressed, **WHEN** the user presses Bold again, **THEN** the group reports `[]`.

### Date ranges

The two date inputs MUST report both `from` and `to` strings on each edit, preserving the other bound. An empty string clears a bound. The caller validates order. A supplied error marks and describes both inputs alongside existing descriptions.

#### Scenario: Reversed dates

**GIVEN** an end date of `2026-03-14`, **WHEN** the start becomes `2026-03-15`, **THEN** the callback receives both dates without swapping them.

### Sliders

A slider MUST expose one thumb per value and preserve scalar or array shape in change and commit callbacks. Controlled values determine the thumb count, otherwise the initial default does. Keyboard changes respect bounds, step and minimum separation. Shift uses the large step.

#### Scenario: One-element range

**GIVEN** an uncontrolled slider starting at `[20]`, **WHEN** the user moves its thumb to 30 and releases it, **THEN** the committed value is `[30]`.

### Select and combobox

Select and combobox accept one choice by default or several with `multiple`. Select MUST distinguish the placeholder from a chosen value. Its list defaults to popper positioning below the trigger, aligned at the start and [joined with it](../themes/index.md#anchored-lists) when space allows, with optional item alignment. An explicit side or alignment keeps the list apart. Combobox offers an editable field or a dropdown with search inside the popup. Default filtering applies to `items` rendered by a list function. Plain children stay unfiltered. With `multiple`, every option shows a box, checked or empty.

#### Scenario: Search choices

**GIVEN** Apple and Pear supplied as items with a list function, **WHEN** the user searches for `pear`, **THEN** only Pear remains.

### Multiple choices and portals

An enabled multiple combobox MUST allow removal of chips by button or keyboard. Disabling the whole control disables chip removal and omits its value from form submission. The list opens in a body portal by default and can stay local.

#### Scenario: Nested Escape

**GIVEN** an open combobox inside a dialog, **WHEN** the user presses Escape once, **THEN** the list closes and the dialog remains open.

## References

[Controls](../../../src/components/ui/) · [Component tests](../../../src/components/ui/__tests__/) · [Combobox browser tests](../../../tests/browser/combobox.pw.ts)

## Changelog

| Date | Change | Document |
| --- | --- | --- |
| 2026-12-27 | Documented the shipped behaviour in 2.6.0 | — |
| 2026-12-28 | Chevron of a disclosure, joined lists and option boxes | [0001](../../changes/0001-ui-themes.md) |
