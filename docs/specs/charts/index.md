# Charts

## Overview

The [chart entry](../../../src/charts.ts) includes the chart parts to compose inside a responsive container. Use parts from the same Recharts instance.

## Requirements

### Series scope

Each chart MUST scope its configuration to its own container. Each supplied series colour becomes `--color-<key>` there. An explicit style on the container wins for the same property. The chart takes its size from the available space.

#### Scenario: Compare two charts

**GIVEN** two containers defining different colours for `sales`, **WHEN** both draw bars using `var(--color-sales)`, **THEN** each uses its own colour.

### Tooltip content

Default tooltip content MUST stay absent when inactive or without payload. An active tooltip uses the series configuration for labels and preserves zero values. A custom row formatter receives value, name, item, index and the underlying row. A label formatter receives the label and full payload.

#### Scenario: Report zero

**GIVEN** an active tooltip with one zero reading, **WHEN** it renders without a custom formatter, **THEN** the reading appears as zero.

### Legend keys

The default legend MUST use each payload value as its configuration key, switching to the data key when `nameKey` is supplied. It displays the configured label or the key, with a configured icon or colour marker unless hidden. Empty payloads produce no legend content.

#### Scenario: Identify a series

**GIVEN** a configured label and icon for `sales`, **WHEN** a legend entry has that value and icons are enabled, **THEN** the label and icon appear together.

## References

[Chart tests](../../../src/components/ui/__tests__/chart.test.tsx) · [Browser example](../../web-faces.md#add-a-chart)

## Changelog

| Date | Change | Document |
| --- | --- | --- |
| 2026-12-27 | Documented the shipped behaviour in 2.6.0 | — |
