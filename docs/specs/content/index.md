# Content and composition

## Overview

The core entry provides composable parts for presenting application data.
The [API reference](../../../llms.txt) describes the individual props and variants.

## Requirements

### Composition

Parts accepting `render` MUST use the supplied element in place of the default. Styled parts expose `data-slot` identifiers and accept caller classes. `cn` combines conditional classes and keeps the last conflicting Tailwind utility. Where class callbacks are supported they receive the current state.

#### Scenario: Render a router link

**GIVEN** a badge with a link supplied through `render`, **WHEN** the badge mounts, **THEN** the link itself carries the badge styles.

### Structure

Cards MUST allow independent header, action, content and footer parts. The title alone supplies no heading level. Separators default to horizontal. Tables preserve native caption, head, body, footer, row and cell semantics in a scrollable wrapper. A row with `aria-selected`, a true or named `aria-current`, or `data-state="selected"` is drawn as selected.

#### Scenario: Fit a wide table

**GIVEN** a card with a table wider than its container, **WHEN** the user scrolls the wrapper horizontally, **THEN** the remaining columns come into view.

### Feedback

An alert MUST default to the alert role. Alerts and badges support default, destructive, success, warning and info variants, with [the same colours](../themes/index.md#semantic-colours) for the same status. Badges also support secondary, outline and ghost. Skeletons take their size from the caller. Progress defaults to zero and clamps numeric input to the range 0–100.

#### Scenario: Cap a measurement

**GIVEN** a progress value of 120, **WHEN** the bar renders, **THEN** the value is 100 and the indicator fills the track.

### Text and overflow

Prose MUST use the surrounding text colour. Text links underline their content. A text block preserves whitespace and scrolls independently of its copy action. A command block displays a prompt per command and keeps it out of the clipboard.

#### Scenario: Copy commands

**GIVEN** two commands `pwd` and `ls`, **WHEN** the user copies the block, **THEN** the copied value is `pwd\nls` with one newline and no prompts.

### Copy feedback

Copy actions MUST send the exact payload to the supplied copy function when present.
If it throws or rejects, the action fails without trying the browser clipboard.
Otherwise, when no function is supplied, an unavailable or rejected browser write
leads to a selection-based copy attempt. For a current request the final result
determines the temporary label, “Copied” or “Copy failed”. Superseded browser
requests cannot start a fallback or publish stale feedback.

#### Scenario: Browser fallback succeeds

**GIVEN** no custom function and a current copy request, **WHEN** the browser
rejects the write but copying the selection succeeds, **THEN** the button
reports “Copied”.

#### Scenario: Custom copy fails

**GIVEN** a copy function that rejects, **WHEN** the user copies a log, **THEN** the button reports failure instead of success.

### Time labels

The timestamp helpers MUST return `Never` for zero or absent timestamps. `formatFullTime` uses US English and the local zone. `formatRelativeTime` uses elapsed whole units for past times, rounded units for future times and `now` from less than five seconds ago to less than one minute ahead.

#### Scenario: Clock skew

**GIVEN** a timestamp 30 seconds ahead, **WHEN** relative time is requested, **THEN** the result is `now`.

## References

[Component tests](../../../src/components/ui/__tests__/) · [Helpers](../../../src/lib/) · [Text block browser tests](../../../tests/browser/text-block.pw.ts)

## Changelog

| Date | Change | Document |
| --- | --- | --- |
| 2026-12-27 | Documented the shipped behaviour in 2.6.0 | — |
| 2026-12-28 | Status variants of badges, and rows drawn as selected | [0001](../../changes/0001-ui-themes.md) |
