# Migration

## Migrating to 3.0

Version 3.0 has a new look, and no way back to the old one: choose between [two themes](theming.md#themes). No export, prop, `data-slot` or token was removed. What follows can need a change in your code. Unless a point names one of them, it is for the npm package and the browser modules.

**Theme.** The default is now `webtui`. For filled panels, small corners and a blue accent, put `data-fx-theme="flat"` on `<html>`. A tx plugin that uses the browser modules or the cells also needs a new range, such as `"ui": "^3.0.0"`; the cells look as before.

**Your own palette.** Parts that shared a token now have their own. If you override one on the left, look at those on the right too:

| Token | Took its colour from it before | Now |
| --- | --- | --- |
| `--background`, `--foreground` | Dialogs, sheets, toasts and chart tooltips | `--popover`, `--popover-foreground`, `--popover-border` |
| `--background`, `--foreground` | Fields and outline buttons | `--field`, `--field-foreground`, `--field-muted`, `--field-destructive` |
| `--accent` | The highlighted option of a list | `--highlight` and its pairs |
| `--accent`, `--muted` | Pressed toggles and selected rows | `--selected` and its pairs, `--selection-mark` |
| `--muted` | Table heads, board lanes, the head of a comment | `--inset`, `--inset-foreground` |
| `--input`, `--muted`, `--primary` | The unfilled part of switches, sliders and progress bars | `--track` |
| `--border` | Edges of panels, and of menus and dialogs | `--frame`, and `--popover-border` |

- `--input` is now the edge of outline and secondary buttons, checkboxes and comboboxes too, and has to be visible on `--background` and `--card`.
- In the browser modules, dialogs, sheets, toasts and outline buttons no longer take `--tx-background` and `--tx-foreground`. Set `--popover` and `--field` if they should.
- `--tx-cursor` also colours the bars of webtui, and `--tx-positive` and `--tx-caution` colour status texts. A host that sets them changes more than before.
- `--chart-1` to `--chart-5` have other hues, in another order.

**Sizes.** Text is 13px on a line of 18px, also in `<body>`, so your own text without a size gets smaller. Controls are lower, and 40px high for a coarse pointer:

| Size | Before | Now |
| --- | --- | --- |
| `default` | 36px | 28px |
| `sm` | 36px | 28px |
| `xs` | 24px | 24px |
| `lg` | 40px | 32px |

- To get other heights, set the tokens, for a mouse only: `@media (pointer: fine) { :root { --control-md: 2.25rem } }`. A height that a class sets works as before, but does not remove the padding.
- `Card`, `Dialog`, `ConfirmDialog` and `Sheet` have 12px of padding instead of 24px, and `Popover` 12px instead of 16px. Change what counts on it, such as `-mx-6` for content from edge to edge, to `-mx-3`.
- Rows of tables and lists are 28px high. Tables have lines between rows, not between columns.

**Titles.** In webtui, a short title that stands first in a `Card`, `PageSection`, `Dialog`, `ConfirmDialog`, `FormDialog` or a `Sheet` at the bottom stands in the top line of the frame. The components measure in the browser whether it fits. It stays inside where it does not, and where something cuts off what is above the frame, such as `overflow-hidden`. The titles of dialogs are at the start on phones too, not in the middle.

**Page sections.** `PageSection` is a panel now. Remove a `Card` that you put around it or directly into it for a frame, or remove the panel with `className="border-0 bg-transparent p-0"`.

**Lists.** Menus, selects and comboboxes open at the start edge of their trigger instead of its middle, and share one frame with it.

- `SelectContent` has `align="start"` by default. With an `align` or a `side` of your own, the list stands apart from its trigger.
- A list is at least as wide as its trigger, and up to 24rem for longer options. The width `var(--anchor-width)`, in Tailwind `className="w-(--anchor-width)"`, keeps a list as wide as the trigger.
- With several values, and in `DropdownMenuCheckboxItem`, each option has a box in front of its text instead of a check mark.
- `ComboboxInput` with `variant="dropdown"` has a visible edge.

**CollapsibleTrigger** has a chevron, unless it has an `<svg>` of its own. If it shows its state in another way, such as with a character, set `indicator={false}`. Put the content into the trigger and not into its `render` element, whose children replace it and the chevron: `<CollapsibleTrigger render={<Button />}>Notes</CollapsibleTrigger>`.

**Badges and alerts.** `Badge` has the new variants `success`, `warning` and `info`, and `destructive` is a red text on a quiet surface instead of a red fill. The status colours of `Alert` are tokens now, so a class such as `text-emerald-600` for a match can become `text-success`. `AlertTitle` wraps instead of cutting after one line.

**Focus, shadows and corners.** The focus is an outline in `--ring` instead of a ring: replace `focus-visible:ring-primary` by `outline-primary`. Popups and buttons have no shadow, and popups are set apart by `--popover-border`. Switches and the thumbs of sliders are not round any more.

**Prose and Markdown.** The sizes are 13px for `sm` and 14px for `base`, and code has the size of the text around it. A code block has a frame in webtui and a fill in flat.

**Others.**

- `ClampedContent` cuts at a dashed line instead of a fade. `fadeFrom` is the colour of the strip below it.
- Outdated items in patterns have muted text instead of being half transparent.
- The labels of `CommandBlock` and `TextBlock` keep their case instead of being in capitals.
- Axes, grids, labels and backgrounds of a chart that have exactly the default colour of Recharts get that of the theme. The `LabelList` of `@fx/ui/charts` has the text colour of the theme if you give it no `fill`.
