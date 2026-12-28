# 0002 — Documentation site foundation

## Summary

Publish the @fx/ui manual and the first interactive examples at [ui.fx.gd](https://ui.fx.gd/).

**Status:** complete

**Depends on:** [Manual](../manual/index.md)

## Design

The home page gives readers three entry points: setup, example pages and the
plain-text API reference. A grouped navigation shows the manual, components
and patterns. On narrow screens it opens from a Menu button. Search filters
the local page index by title, description and manual text. It needs no service and accepts
a keyboard or pointer.

Readers control the visual theme and the colour mode separately. The site
applies its preferences before first paint, so the examples and their
surrounding page use the same tokens as any consuming application.

The manual pages render the repository's Markdown. Heading fragments work
from a direct link, and links among included guides lead to the matching site
pages. A link to a repository file without a site page takes the reader to
that file on GitHub.

An example page shows the live example, code to copy, key props and
accessibility guidance. A standalone TSX file supplies both the demo and the
code to copy. TypeScript checks that file against the same public entry points
the package exposes. The route index drives navigation, search and the static
HTML entry for every page. The complete catalog will add a check that each
public component and pattern has a page. Storybook remains the development
workbench for isolated variants and states.

## Acceptance criteria

- The site MUST build on pull requests and publish the static output to GitHub
  Pages on pushes to main. Site-only changes MUST run independently of package
  preview and release workflows.
- Direct URLs MUST open the home page, the manual, the example pages and
  `/llms.txt` on a static host.
- The foundation MUST provide working Button, Dialog, Charts and ResourceList
  examples. The example sources MUST pass the site type check.
- Navigation, search, appearance controls and example interactions MUST work by
  keyboard and fit at phone and desktop widths.

## Verification

Build the documentation using the commands in
[its development guide](../site/README.md). Check deep links and fragments,
search, navigation, code copying, the live demos and all four combinations of
theme and colour mode. Check the deployed root and a direct example URL in a
browser after the Pages workflow runs.

## Tasks

- [x] Add the documentation shell, route index, local search and manual.
- [x] Add the shared example layout and the first four pages.
- [x] Type-check and build in CI, and deploy the static site from main.

The complete catalog and example screens are a separate change.
