# Resource views

## Overview

The host supplies records with unique IDs, handles navigation and owns persistence. Shared field definitions describe list, tree, detail and [board](../boards/index.md) data. A view is plain JSON containing search, filters and sort.

## Requirements

### Page navigation

A page MUST report the original address and event to `onNavigate` for uncancelled primary clicks on relative links in the same window, including its React portals. Modified clicks, downloads, protocol-relative addresses and addresses with a scheme bypass the callback. The host can prevent browser navigation. Area links precede breadcrumbs and view navigation.

#### Scenario: Follow a link

**GIVEN** a relative link inside a popup belonging to the page, **WHEN** it is clicked normally, **THEN** the callback receives the address as written.

### Fields and layout

The first visible field MUST supply the list or tree title, optionally linked. List columns can request wrapping, truncation or content width. Details present visible properties and accompanying content for an available item. Custom rendering changes display without replacing the underlying field value used by view operations.

#### Scenario: Long value

**GIVEN** a truncated column, **WHEN** its text exceeds the available width, **THEN** the full value remains in the document.

### Local views

`applyResourceView` MUST return a new array matching every case-insensitive search word across searchable fields and every active known filter, accepting any selected value per field. Hidden fields participate. Filters use string keys, ISO dates and `""` for missing values. Sorting uses a custom comparison or option order and typed values, keeping empty values last in either direction.

#### Scenario: Search by label

**GIVEN** a searchable option labelled Open with key `o`, **WHEN** searching for `OPEN` and filtering on `o`, **THEN** the record passes both tests.

### Changing a view

Lists and standalone filters MUST report the requested view and change cause to their handler. Controlled views follow their owner. Manual lists display supplied rows in order. Sort buttons cycle ascending, descending, off. Filter menus retain selected values missing from the items and allow multiple choices by default.

#### Scenario: Clear a view

**GIVEN** a sorted list narrowed by a search, **WHEN** the user clears search and filters, **THEN** the requested view retains sorting.

### Tree expansion

Trees MUST distinguish leaves from loadable branches and report user toggles separately from externally supplied expansion. Closing an ancestor preserves descendant expansion in an uncontrolled tree. IDs must be unique across the tree.

#### Scenario: Load children later

**GIVEN** a collapsed branch with a child loading descriptor, **WHEN** the user opens it, **THEN** the host can start loading from that notification. Initial expansion alone sends no such request.

### Loading and recovery

Lists, trees, details, boards and timelines MUST retain supplied content during refresh and show failures alongside it. A failed initial load differs from an empty result. List headers survive failure without rows. An error offers retry when a handler is supplied. Null, undefined, booleans and empty strings produce no error alert.

#### Scenario: Retry an empty list

**GIVEN** a sortable list with a failed first request and a retry handler, **WHEN** the user activates “Try again”, **THEN** the handler runs without submitting a surrounding form and sorting remains available.

### Earlier results

Lists, boards and trees MUST dim and announce earlier results after 300 ms of continuous loading with nonempty outdated items. A transition from that indication to current results announces completion only when loading and outdated are both false without error.

#### Scenario: Failed refresh

**GIVEN** earlier results already announced, **WHEN** loading ends with an error, **THEN** dimming ends without announcing current results.

## References

[Pattern guide](../../../README.md#patterns) · [View operations](../../../src/components/patterns/resource.ts) · [Browser tests](../../../tests/browser/resource-list.pw.ts)

## Changelog

| Date | Change | Document |
| --- | --- | --- |
| 2026-12-27 | Documented the shipped behaviour in 2.6.0 | — |
