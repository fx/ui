# Threads and timelines

## Overview

A thread presents a labelled list of supplied items. A timeline combines comments and events in input order and shares the [resource loading states](../resources/index.md#loading-and-recovery).

## Requirements

### Authors and comments

A comment MUST present an article with an accent stripe and optional highlight. A header action stays pinned while author information wraps. An avatar uses an icon or up to two initials and exposes its label unless decorative. `identityIndex` maps the same key and count consistently to a one-based tone, defaulting to eight choices and rejecting nonpositive or noninteger counts.

#### Scenario: Decorative avatar

**GIVEN** an author name beside its decorative avatar, **WHEN** assistive technology reads the header, **THEN** the avatar does not repeat the name.

### Clipped content

Clamped content MUST offer expansion only when its measured natural height exceeds the maximum times the threshold (defaults 20rem and 1.5). Focusing clipped content requests expansion. With no resize observer it stays readable in full.

#### Scenario: Reach a link

**GIVEN** an uncontrolled collapsed body with a link below the cutoff, **WHEN** the link receives keyboard focus, **THEN** the body expands to expose it.

### Thread range

`useCollapsedRange` MUST by default retain one leading item and five trailing items, hiding the middle only when at least three items would be hidden. A forced visible index inside that range suppresses the fold. Explicit expansion persists as the thread grows.

#### Scenario: Boundary case

**GIVEN** nine items and no forced index, **WHEN** the default range is requested, **THEN** three middle items are hidden.

### Timeline folds

Optional middle folds MUST retain their original hidden membership as entries arrive. New entries stay visible. A list that empties can fold afresh. A newly highlighted reply opens its enclosing folds.

#### Scenario: Append an event

**GIVEN** an already folded timeline, **WHEN** an event arrives in the middle, **THEN** it is visible without revealing previously hidden entries.

### Following a comment

Following a same-page link to a highlighted reply again MUST reopen replies folded around it. Matching includes the query and decoded fragment. Linked comments can take programmatic focus without becoming regular tab stops. Hosts coordinating router scroll can use the [web face example](../../web-faces.md#link-to-a-part-of-a-page).

#### Scenario: Return to a reply

**GIVEN** a highlighted reply folded by the reader, **WHEN** the reader follows its fragment link again, **THEN** the enclosing replies reopen.

## References

[Thread guide](../../manual/components.md#comment-threads) · [Timeline](../../../src/components/patterns/timeline.tsx) · [Thread tests](../../../src/components/ui/__tests__/thread.test.tsx)

## Changelog

| Date | Change | Document |
| --- | --- | --- |
| 2026-12-27 | Documented the shipped behaviour in 2.6.0 | — |
