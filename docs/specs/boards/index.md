# Boards

## Overview

A board groups [resource records](../resources/index.md) into lanes. The host owns saved order, totals and error details.

## Requirements

### Lanes

Boards MUST use the first value of the lane field, drawing option lanes in option order and additional lanes for unlisted or missing values. Only option lanes accept incoming cards. The supplied item order determines initial order within lanes.

#### Scenario: Missing status

**GIVEN** a card without a value, **WHEN** the board draws it, **THEN** it appears in the empty-value lane after the options.

### Moving cards

Movable cards MUST support dragging and a keyboard-accessible menu. Moving requires `onMove` and respects `canMove`. The callback receives the item, displayed origin `from`, destination `lane` and following card `before` or null at the end. `fixedOrder` permits only lane changes with null `before`.

#### Scenario: Leave an unlisted lane

**GIVEN** a movable card without a status and fixed order, **WHEN** moved to an option lane, **THEN** the callback reports `from` as `""` and `before` as null.

### Pending saves

The board MUST display moves immediately, announce moves and failures, and roll back failed moves without losing other successful moves. While saves overlap, incoming order and lane changes wait. If a destination disappears, a card pending there is hidden. After settlement a fresh items array supplies the authoritative arrangement.

#### Scenario: Overlapping moves

**GIVEN** two cards moving to different lanes, **WHEN** one save rejects while the other is pending, **THEN** the rejected move drops out and the other still applies.

### Partial lanes

The board MUST distinguish loaded counts from supplied totals and indicate more cards when the total is unknown. It accounts for local moves against the totals supplied with the records. A lane footer can host a load action.

#### Scenario: Unknown total

**GIVEN** twenty loaded cards and a total of `more`, **WHEN** the lane appears, **THEN** its count is `20+`.

## References

[Move behaviour](../../../src/components/patterns/board-moves.ts) · [Pattern tests](../../../src/components/patterns/__tests__/)

## Changelog

| Date | Change | Document |
| --- | --- | --- |
| 2026-12-27 | Documented the shipped behaviour in 2.6.0 | — |
