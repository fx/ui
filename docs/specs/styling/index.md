# Styling and colour modes

## Overview

The library ships two [visual themes](../themes/index.md), each with light and dark
values, semantic accents, five chart colours and eight identity pairs. This spec
covers how a page supplies the styles, selects the mode and overrides values, which
is the same in both. See the [token reference](../../tokens.md) for values and role
assignments.

## Requirements

### Stylesheet integration

The package MUST expose `@fx/ui/styles/globals.css` for a Tailwind v4 entry
that scans the compiled library and application. The browser stylesheet includes
the component rules and a [fixed utility set](../../utilities.md). Applications
supply any additional rules. Both expose colour, control size and radius variables.

#### Scenario: Style application markup

**GIVEN** a browser page without a CSS compiler, **WHEN** a supported utility such as `flex` is added, **THEN** the rule is already present.

### Package mode

The package MUST default to light tokens and apply dark tokens on and inside
`.dark`, including nested sections. The page chooses the class and matching
native colour scheme. The library provides no preference storage.

#### Scenario: Scope dark content

**GIVEN** a light page with two sections, **WHEN** one gets the dark class, **THEN** only its subtree receives the dark token values.

### Browser mode

In browsers supporting `light-dark()`, colours MUST follow the effective
`color-scheme` where an element is drawn. A dark class alone does not select
dark colours. Nested sections can change scheme, but inherited text keeps its
parent colour until set locally. Portals follow their destination. Without
`light-dark()`, the package class behaviour applies.

#### Scenario: Open a popup

**GIVEN** a dark section inside a light body in a modern browser, **WHEN** the section opens a popup portalled to that body, **THEN** the popup uses light colours.

### Host values and precedence

Library tokens MUST take the [mapped roles](../../tokens.md#host-theme) when
supplied, falling back individually to the current mode. Set host variables at
the root or, for the package, on the dark scope. Modern browser modules also
accept `--tx-background` and `--tx-foreground` for the page itself, not for
panels, popups or fields, with foreground ahead of `--tx-content`. The class
fallback ignores both canvas variables. Later consumer token rules of equal
specificity win. Fixed host colours stay fixed across modes.

#### Scenario: Override a single colour

**GIVEN** host chrome and a later root override of the border token, **WHEN** the page switches scheme, **THEN** the override still controls borders and the host still supplies the input line.

### Destructive contrast

With relative colour support, text on a host danger fill MUST use the more
legible of black and white. Older browsers retain the mode's default foreground.
Applications overriding the token directly own the matching foreground.

#### Scenario: Host supplies a pale danger colour

**GIVEN** relative colour support, **WHEN** the host sets danger to white, **THEN** a destructive button draws black text.

## References

[Token source](../../../src/tokens/tokens.ts) · [Token tests](../../../src/tokens/__tests__/tokens.test.ts) ·
[Browser colour tests](../../../tests/browser/colours.pw.ts) · [Focus tests](../../../tests/browser/focus.pw.ts)

## Changelog

| Date | Change | Document |
| --- | --- | --- |
| 2026-12-27 | Documented the shipped behaviour in 2.6.0 | — |
| 2026-12-28 | Two themes, and canvas variables that colour only the page | [0001](../../changes/0001-ui-themes.md) |
