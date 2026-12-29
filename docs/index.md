# Documentation

Start with the [manual](manual/index.md), the [browser modules](browser-modules.md)
or the [tx plugin guide](cells.md). For a complete example, follow
[Write a tx web face](web-faces.md).

## Specs

| Spec | Description | Status |
|------|-------------|--------|
| [Architecture and distribution](specs/architecture/index.md) | Package boundaries, browser assets and release tags | active |
| [Boards](specs/boards/index.md) | Lane membership, movement and pending saves | active |
| [Cells for tx plugins](specs/cells/index.md) | Terminal layout, result limits, search and Markdown | active |
| [Charts](specs/charts/index.md) | Series configuration, tooltip formatting and legends | active |
| [Content and composition](specs/content/index.md) | Layout, feedback, prose, copying and formatting helpers | active |
| [Controls and selection](specs/controls/index.md) | Input values, keyboard interaction and controlled state | active |
| [Form dialogs](specs/forms/index.md) | Typed editing, validation, submission and discard confirmation | active |
| [Markdown for the web](specs/markdown/index.md) | Untrusted text, link recognition, image loading and limits | active |
| [Overlays and notifications](specs/overlays/index.md) | Popup focus, dismissal, positioning and toast delivery | active |
| [Resource views](specs/resources/index.md) | Pages, field values, list views, trees and load states | active |
| [Styling and colour modes](specs/styling/index.md) | Token overrides, host roles and light and dark mode selection | active |
| [Threads and timelines](specs/threads/index.md) | Author identity, clipping, folding and linked replies | active |
| [UI themes](specs/themes/index.md) | Visual themes, independent colour modes, density and focus | active |

## Changes

| # | Change | Spec | Status | Depends On |
|---|--------|------|--------|------------|
| 0001 | [Ship two UI themes](changes/0001-ui-themes.md) | [UI themes](specs/themes/index.md) | complete | — |
| 0002 | [Documentation site foundation](changes/0002-documentation-site.md) | — | complete | — |
| 0003 | [Component catalog and example screens](changes/0003-documentation-catalog.md) | — | complete | [0002](changes/0002-documentation-site.md) |

## References

- [Public API](../llms.txt), [design tokens](tokens.md) and [browser utilities](utilities.md)
- [Releasing](releasing.md) and [task history](tasks.md)
