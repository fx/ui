# 0003 — Component catalog and example screens

## Summary

Complete the [documentation site](0002-documentation-site.md) with
copyable examples for the public component and pattern catalog and complete
screens that show several of them working together.

**Status:** complete

**Depends on:** [Documentation site foundation](0002-documentation-site.md)

## Design

Page metadata describes the use case, key props and accessibility. The site
uses one standalone TSX source for each live demo and the corresponding code
to copy. Each route loads its example on demand. Metadata remains available for
navigation and local search.

The catalog check follows the package's public export entry points to the
authored component modules. It checks that every such module has a route,
that each route has an example, and that example paths are unique. Compound
parts share the page for their module. The charts page introduces the Recharts
parts re-exported by the charts entry. Functions for text cells remain in the
manual.

## Acceptance criteria

- Each public component and pattern MUST have a live example and copyable,
  type-checked source.
- The site MUST include complete directory, board, inventory, dashboard,
  and discussion screens.
- The site build workflow MUST check for uncovered public component modules,
  invalid registrations, and orphaned demo files.
- Browser verification MUST cover Chromium, Firefox and WebKit, both
  themes and colour modes, and desktop and phone layouts, including automated
  accessibility checks.

## Tasks

- [x] Add component and pattern examples and include all routes in navigation
  and search.
- [x] Compose complete screens with working navigation, filters and editing.
- [x] Check catalog coverage and example types in the site workflow.
