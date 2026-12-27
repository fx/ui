# Cells for tx plugins

## Overview

The ui plugin accepts plain data. Rendering functions return tx nodes and the search function returns IDs. The caller owns focus, state, scrolling and input.

## Requirements

### Request and result limits

Calls MUST ignore unknown members, reject invalid known fields and enforce the [function limits](../../cells.md#functions), including a maximum of 1,000,000 bytes of UTF-8 JSON per result. Size inputs are positive whole numbers.

#### Scenario: Invalid dimensions

**GIVEN** a valid `wrap` request, **WHEN** the caller sets width to zero, **THEN** the error names `wrap` and `width`.

### Presentation and input

Drawn nodes MUST use tx roles for colours. Click IDs require a supplied prefix and an eligible target. Markdown links work independently of click IDs. Tabs keep the active tab in view when space is limited. Key hints flow in order up to the row limit.

#### Scenario: Unfocused tabs

**GIVEN** active tab `beds` and prefix `tab:`, **WHEN** focus moves away, **THEN** the active role changes from `cursor` to `strong` and the click ID remains `tab:beds`.

### Wrapping

`wrap` MUST break text by terminal cell width without splitting measured character clusters. It preserves empty lines and marks omitted nonempty content with an ellipsis at the row limit.

#### Scenario: Truncated text

**GIVEN** `one two` at width four, **WHEN** the caller requests one row, **THEN** the text ends in `…` and fits four cells.

### Tables

Tables MUST size columns across rows and keep the active row visible unless `top` selects the viewport. A titled header stays visible when space permits. Missing cells appear empty.

#### Scenario: Manual scrolling

**GIVEN** three rows, a titled column and height two, **WHEN** `top` is one and the first row is active, **THEN** the header and second row appear.

### Search and selection

`filter` and `palette` MUST agree on case-insensitive label matches and order. Every query word counts within the first 200 UTF-16 units. Prefix, word start, substring and ordered subsequence rank from best to worst. Groups stay together by best score.

#### Scenario: One available row

**GIVEN** labels `Sow peas` and `Peas`, **WHEN** the query is `peas`, **THEN** `filter` ranks `Peas` first and a height-one palette shows only the query row.

### Markdown

Terminal Markdown MUST return wrapped rows with literal HTML and restrict clickable addresses to the [supported subset](../../cells.md#markdown) of HTTP, HTTPS and mailto. Images become links or text. Input over 20,000 UTF-16 units or output over 5,000 rows raises an error.

#### Scenario: Relative address

**GIVEN** `[guide](docs/guide.md)`, **WHEN** rendered at width 40, **THEN** `guide (docs/guide.md)` appears without a clickable address.

## References

[Plugin guide](../../cells.md) · [Public types](../../../src/cells/api.ts) · [Contract tests](../../../src/cells/__tests__/)

## Changelog

| Date | Change | Document |
| --- | --- | --- |
| 2026-12-27 | Documented the shipped behaviour in 2.6.0 | — |
