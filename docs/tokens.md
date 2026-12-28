<!-- Generated from src/tokens by `bun run tokens`. Do not edit. -->

# Design tokens

Every token is a CSS variable. Consumers can override the colours, sizes and `--radius` in their own `:root` and `.dark` rules, and the radius steps, text sizes, fonts and animations in an `@theme inline` block. Load the `:root` and `.dark` rules after the library stylesheet, because the later rule wins. Tailwind utilities such as `bg-card`, `rounded-md`, `text-ui`, `font-mono` and `animate-collapsible-down` use them.

There are two themes, `webtui` and `flat`, each with light and dark values. `data-fx-theme="flat"` on the root element selects the second one. Without the attribute, or with any other value, it is `webtui`.

This page describes the package stylesheet, where the `dark` class selects the dark values. In the stylesheet of the browser modules `color-scheme` selects them, and the page can also supply its background; see [Colour scheme](browser-modules.md#colour-scheme).

## Colours

| Token | Description |
| --- | --- |
| `--background` | The page behind everything. |
| `--foreground` | Default text. |
| `--card` | Cards, sections and other panels. |
| `--card-foreground` | Text on `card`. |
| `--popover` | Popovers, menus, dialogs and select lists. |
| `--popover-foreground` | Text on `popover`. |
| `--primary` | The main action, links and the filled part of checked controls, sliders and progress bars. |
| `--primary-foreground` | Text on `primary`. |
| `--secondary` | Fill of neutral badges and other quiet labels. |
| `--secondary-foreground` | Text on `secondary`. |
| `--muted` | Inset surface: code blocks, table heads and footers. |
| `--muted-foreground` | Secondary text: descriptions, placeholders, captions. |
| `--accent` | Background of a hovered item. |
| `--accent-foreground` | Text on `accent`. |
| `--field` | Fill of form fields and of secondary actions. |
| `--field-foreground` | Text on `field`, and the thumb on `track`. |
| `--track` | The unfilled part of a switch, slider or progress bar. |
| `--highlight` | The highlighted option of a list. |
| `--highlight-foreground` | Text, control edges and focus indicator on `highlight`. |
| `--highlight-muted` | Secondary text and shortcuts on `highlight`. |
| `--highlight-destructive` | Destructive labels on `highlight`. |
| `--selected` | The current page, active tab, pressed toggle or selected row. |
| `--selected-foreground` | Text, control edges and focus indicator on `selected`. |
| `--selected-muted` | Secondary text on `selected`. |
| `--selected-destructive` | Destructive labels on `selected`. |
| `--selection-mark` | The mark beside a selected or current item. Clear where the bar already shows it. |
| `--destructive` | Errors and destructive actions, as text, as a fill and as the edge of an invalid control. |
| `--destructive-foreground` | Text on `destructive`. |
| `--destructive-surface` | Behind `destructive` text in badges and messages. |
| `--success` | Text for a good state. |
| `--success-surface` | Behind `success` text in badges and messages. |
| `--warning` | Text for a state that needs attention. |
| `--warning-surface` | Behind `warning` text in badges and messages. |
| `--info` | Text for neutral information. |
| `--info-surface` | Behind `info` text in badges and messages. |
| `--border` | Dividers. Decorative, so it can be faint. |
| `--frame` | The edge around panels. Decorative, and clear where the fill sets a panel apart. |
| `--popover-border` | The edge around menus, dialogs and other floating surfaces. Often their only outline. |
| `--input` | The edge of form controls. On an inverse bar, use the text colour of the bar instead. |
| `--ring` | Focus indicator. Inside `highlight` or `selected`, the text colour of the bar takes its place. |
| `--chart-1` | First chart series. |
| `--chart-2` | Second chart series. |
| `--chart-3` | Third chart series. |
| `--chart-4` | Fourth chart series. |
| `--chart-5` | Fifth chart series. |
| `--identity-1` | Red accent for a person or other identity. |
| `--identity-1-foreground` | Text on `identity-1`. |
| `--identity-2` | Amber accent for a person or other identity. |
| `--identity-2-foreground` | Text on `identity-2`. |
| `--identity-3` | Green accent for a person or other identity. |
| `--identity-3-foreground` | Text on `identity-3`. |
| `--identity-4` | Teal accent for a person or other identity. |
| `--identity-4-foreground` | Text on `identity-4`. |
| `--identity-5` | Sky blue accent for a person or other identity. |
| `--identity-5-foreground` | Text on `identity-5`. |
| `--identity-6` | Blue accent for a person or other identity. |
| `--identity-6-foreground` | Text on `identity-6`. |
| `--identity-7` | Purple accent for a person or other identity. |
| `--identity-7-foreground` | Text on `identity-7`. |
| `--identity-8` | Pink accent for a person or other identity. |
| `--identity-8-foreground` | Text on `identity-8`. |
| `--inset` | Parts set into a page or a panel: code blocks, board lanes, the heads of tables and comments. |
| `--inset-foreground` | Text on `inset`. |
| `--field-muted` | Placeholders on `field`. |
| `--field-destructive` | The edge of an invalid field. |

The values below apply when the host sets no `--tx-*` variable. "Host role" is the role a token follows when the host does; see [Host theme](#host-theme).

### webtui, the default

| Token | Light | Dark | Host role | Why |
| --- | --- | --- | --- | --- |
| `--background` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | A surface; every host role names text or lines. |
| `--foreground` | `oklch(0.244 0 0)` | `oklch(0.87 0 0)` | `content` | The page's own text. |
| `--card` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | A surface; every host role names text or lines. |
| `--card-foreground` | `oklch(0.244 0 0)` | `oklch(0.87 0 0)` | `content` | The card's own text. |
| `--popover` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | A surface; every host role names text or lines. |
| `--popover-foreground` | `oklch(0.244 0 0)` | `oklch(0.87 0 0)` | `content` | The popover's own text. |
| `--primary` | `oklch(0.244 0 0)` | `oklch(0.87 0 0)` | none | Names the main action, not emphasized text, so `strong` does not fit. |
| `--primary-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | Follows `primary`, which takes no role; `content` would vanish on it. |
| `--secondary` | `oklch(0.925 0 0)` | `oklch(0.285 0 0)` | none | A surface; every host role names text or lines. |
| `--secondary-foreground` | `oklch(0.244 0 0)` | `oklch(0.87 0 0)` | `content` | Ordinary text on a neutral surface. |
| `--muted` | `oklch(0.955 0 0)` | `oklch(0.226 0 0)` | none | A surface. The `muted` role is text: `muted-foreground` takes it. |
| `--muted-foreground` | `oklch(0.475 0 0)` | `oklch(0.686 0 0)` | `muted` | De-emphasized text. The role's exact colour is used, not a mix, so the host's choice stands. |
| `--accent` | `oklch(0.93 0 0)` | `oklch(0.27 0 0)` | none | Follows the pointer, not the active row that `cursor` marks, and keeps ordinary text on it. |
| `--accent-foreground` | `oklch(0.244 0 0)` | `oklch(0.87 0 0)` | `content` | Ordinary text on a neutral surface. |
| `--field` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | A surface; every host role names text or lines. |
| `--field-foreground` | `oklch(0.244 0 0)` | `oklch(0.87 0 0)` | `content` | Ordinary text on a neutral surface. |
| `--track` | `oklch(0.858 0 0)` | `oklch(0.35 0 0)` | none | A fill between two others. `chrome` colours the line around it, which would vanish on a track of the same colour. |
| `--highlight` | `oklch(0.244 0 0)` | `oklch(0.87 0 0)` | `cursor`, where the text can follow | Marks the active row, which is the inverse bar that `cursor` colours. It takes the host's colour only where the text on it can be derived from it. |
| `--highlight-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | legible on `cursor` | No role names text on a `cursor` bar, so it is derived from that bar. Labels and icons keep the meaning that the colour gives elsewhere. |
| `--highlight-muted` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | legible on `cursor` | No role names text on a `cursor` bar, so it is derived from that bar. Labels and icons keep the meaning that the colour gives elsewhere. |
| `--highlight-destructive` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | legible on `cursor` | No role names text on a `cursor` bar, so it is derived from that bar. Labels and icons keep the meaning that the colour gives elsewhere. |
| `--selected` | `oklch(0.244 0 0)` | `oklch(0.87 0 0)` | `cursor`, where the text can follow | Marks the active row, which is the inverse bar that `cursor` colours. It takes the host's colour only where the text on it can be derived from it. |
| `--selected-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | legible on `cursor` | No role names text on a `cursor` bar, so it is derived from that bar. Labels and icons keep the meaning that the colour gives elsewhere. |
| `--selected-muted` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | legible on `cursor` | No role names text on a `cursor` bar, so it is derived from that bar. Labels and icons keep the meaning that the colour gives elsewhere. |
| `--selected-destructive` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | legible on `cursor` | No role names text on a `cursor` bar, so it is derived from that bar. Labels and icons keep the meaning that the colour gives elsewhere. |
| `--selection-mark` | `transparent` | `transparent` | none | Not drawn: the bar shows the selection, and `cursor` colours that. |
| `--destructive` | `oklch(0.462 0.175 26.6)` | `oklch(0.725 0.137 23.7)` | `danger` | Content whose state is bad. When the host gives `danger` no hue, errors look like ordinary text; that is its choice and is not compensated. |
| `--destructive-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | legible on `danger` | No role names text on a `danger` fill, so it is derived from that fill. |
| `--destructive-surface` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | A surface; every host role names text or lines. |
| `--success` | `oklch(0.443 0.107 149)` | `oklch(0.759 0.102 153.1)` | `positive` | Content whose state is good. |
| `--success-surface` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | A surface; every host role names text or lines. |
| `--warning` | `oklch(0.456 0.0994 69.1)` | `oklch(0.775 0.1186 81.7)` | `caution` | Content whose state needs attention. |
| `--warning-surface` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | A surface; every host role names text or lines. |
| `--info` | `oklch(0.453 0.1 246.5)` | `oklch(0.748 0.08 241.7)` | none | No role means information; `content` would make it ordinary text. |
| `--info-surface` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | A surface; every host role names text or lines. |
| `--border` | `oklch(0.833 0 0)` | `oklch(0.32 0 0)` | `chrome` | Lines between parts of a surface. |
| `--frame` | `oklch(0.65 0 0)` | `oklch(0.428 0 0)` | `chrome` | The edge a surface draws around its content. |
| `--popover-border` | `oklch(0.244 0 0)` | `oklch(0.77 0 0)` | `chrome` | The edge a surface draws around its content. |
| `--input` | `oklch(0.545 0 0)` | `oklch(0.62 0 0)` | `chrome` | The frame of a control. Its fill is `field`, which stays apart from this line. |
| `--ring` | `oklch(0.244 0 0)` | `oklch(0.87 0 0)` | `cursor` | Marks where the keyboard is. |
| `--chart-1` | `oklch(0.449 0.121 254.5)` | `oklch(0.592 0.137 249)` | none | Tells data series apart, which no role means. |
| `--chart-2` | `oklch(0.611 0.1434 53.3)` | `oklch(0.767 0.131 63.9)` | none | Tells data series apart, which no role means. |
| `--chart-3` | `oklch(0.594 0.108 175.2)` | `oklch(0.744 0.1355 168.9)` | none | Tells data series apart, which no role means. |
| `--chart-4` | `oklch(0.623 0.144 308.9)` | `oklch(0.78 0.103 296.1)` | none | Tells data series apart, which no role means. |
| `--chart-5` | `oklch(0.429 0.144 2.3)` | `oklch(0.613 0.157 358.4)` | none | Tells data series apart, which no role means. |
| `--identity-1` | `oklch(0.52 0.13 25)` | `oklch(0.78 0.11 25)` | none | Tells people apart, which no role means. |
| `--identity-1-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | Follows `identity-1`, which takes no role. |
| `--identity-2` | `oklch(0.52 0.11 70)` | `oklch(0.78 0.11 70)` | none | Tells people apart, which no role means. |
| `--identity-2-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | Follows `identity-2`, which takes no role. |
| `--identity-3` | `oklch(0.52 0.13 140)` | `oklch(0.78 0.11 140)` | none | Tells people apart, which no role means. |
| `--identity-3-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | Follows `identity-3`, which takes no role. |
| `--identity-4` | `oklch(0.52 0.09 185)` | `oklch(0.78 0.11 185)` | none | Tells people apart, which no role means. |
| `--identity-4-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | Follows `identity-4`, which takes no role. |
| `--identity-5` | `oklch(0.52 0.1 230)` | `oklch(0.78 0.11 230)` | none | Tells people apart, which no role means. |
| `--identity-5-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | Follows `identity-5`, which takes no role. |
| `--identity-6` | `oklch(0.52 0.13 265)` | `oklch(0.78 0.11 265)` | none | Tells people apart, which no role means. |
| `--identity-6-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | Follows `identity-6`, which takes no role. |
| `--identity-7` | `oklch(0.52 0.13 300)` | `oklch(0.78 0.11 300)` | none | Tells people apart, which no role means. |
| `--identity-7-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | Follows `identity-7`, which takes no role. |
| `--identity-8` | `oklch(0.52 0.13 345)` | `oklch(0.78 0.11 345)` | none | Tells people apart, which no role means. |
| `--identity-8-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | Follows `identity-8`, which takes no role. |
| `--inset` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | as `--card` | What webtui draws on the ground of a panel, flat gives a tone of its own. |
| `--inset-foreground` | `oklch(0.244 0 0)` | `oklch(0.87 0 0)` | as `--card-foreground` | What webtui draws on the ground of a panel, flat gives a tone of its own. |
| `--field-muted` | `oklch(0.475 0 0)` | `oklch(0.686 0 0)` | as `--muted-foreground` | The value of `muted-foreground`, which an inverse bar replaces by its own text colour. |
| `--field-destructive` | `oklch(0.462 0.175 26.6)` | `oklch(0.725 0.137 23.7)` | as `--destructive` | The value of `destructive`, which an inverse bar replaces by its own text colour. |

### flat, with `data-fx-theme="flat"` on the root element

| Token | Light | Dark | Host role | Why |
| --- | --- | --- | --- | --- |
| `--background` | `oklch(0.956 0.006 239.8)` | `oklch(0.203 0.008 248.2)` | none | A surface; every host role names text or lines. |
| `--foreground` | `oklch(0.253 0.023 238)` | `oklch(0.923 0.004 236.5)` | `content` | The page's own text. |
| `--card` | `oklch(1 0 0)` | `oklch(0.241 0.01 248.2)` | none | A surface; every host role names text or lines. |
| `--card-foreground` | `oklch(0.253 0.023 238)` | `oklch(0.923 0.004 236.5)` | `content` | The card's own text. |
| `--popover` | `oklch(1 0 0)` | `oklch(0.294 0.012 248.2)` | none | A surface; every host role names text or lines. |
| `--popover-foreground` | `oklch(0.253 0.023 238)` | `oklch(0.923 0.004 236.5)` | `content` | The popover's own text. |
| `--primary` | `oklch(0.451 0.0912 233.7)` | `oklch(0.798 0.065 223.2)` | none | Names the main action, not emphasized text, so `strong` does not fit. |
| `--primary-foreground` | `oklch(1 0 0)` | `oklch(0.241 0.029 231.5)` | none | Follows `primary`, which takes no role; `content` would vanish on it. |
| `--secondary` | `oklch(0.91 0.014 233.8)` | `oklch(0.344 0.016 244.7)` | none | A surface; every host role names text or lines. |
| `--secondary-foreground` | `oklch(0.253 0.023 238)` | `oklch(0.923 0.004 236.5)` | `content` | Ordinary text on a neutral surface. |
| `--muted` | `oklch(0.936 0.009 232.4)` | `oklch(0.269 0.01 242.1)` | none | A surface. The `muted` role is text: `muted-foreground` takes it. |
| `--muted-foreground` | `oklch(0.469 0.027 238.2)` | `oklch(0.742 0.016 241.9)` | `muted` | De-emphasized text. The role's exact colour is used, not a mix, so the host's choice stands. |
| `--accent` | `oklch(0.926 0.013 236.6)` | `oklch(0.329 0.014 244.1)` | none | Follows the pointer, not the active row that `cursor` marks, and keeps ordinary text on it. |
| `--accent-foreground` | `oklch(0.253 0.023 238)` | `oklch(0.923 0.004 236.5)` | `content` | Ordinary text on a neutral surface. |
| `--field` | `oklch(0.971 0.004 236.5)` | `oklch(0.203 0.008 248.2)` | none | A surface; every host role names text or lines. |
| `--field-foreground` | `oklch(0.253 0.023 238)` | `oklch(0.923 0.004 236.5)` | `content` | Ordinary text on a neutral surface. |
| `--track` | `oklch(0.866 0.016 233.1)` | `oklch(0.358 0.017 241.4)` | none | A fill between two others. `chrome` colours the line around it, which would vanish on a track of the same colour. |
| `--highlight` | `oklch(0.926 0.013 236.6)` | `oklch(0.358 0.017 241.4)` | none | A tone behind ordinary text. `cursor` is the colour of an inverse bar, on which that text would vanish. |
| `--highlight-foreground` | `oklch(0.253 0.023 238)` | `oklch(0.923 0.004 236.5)` | `content` | Ordinary text on a tone. |
| `--highlight-muted` | `oklch(0.469 0.027 238.2)` | `oklch(0.742 0.016 241.9)` | `muted` | De-emphasized text on a tone. |
| `--highlight-destructive` | `oklch(0.471 0.169 27)` | `oklch(0.776 0.109 24)` | `danger` | Content whose state is bad, on a tone. |
| `--selected` | `oklch(0.914 0.024 227.7)` | `oklch(0.355 0.042 228.6)` | none | A tone behind ordinary text. `cursor` is the colour of an inverse bar, on which that text would vanish. |
| `--selected-foreground` | `oklch(0.341 0.065 235.3)` | `oklch(0.927 0.026 224.2)` | `content` | Ordinary text on a tone. |
| `--selected-muted` | `oklch(0.469 0.027 238.2)` | `oklch(0.742 0.016 241.9)` | `muted` | De-emphasized text on a tone. |
| `--selected-destructive` | `oklch(0.471 0.169 27)` | `oklch(0.776 0.109 24)` | `danger` | Content whose state is bad, on a tone. |
| `--selection-mark` | `oklch(0.451 0.0912 233.7)` | `oklch(0.798 0.065 223.2)` | none | An accent of the theme. The tone it stands on does not follow `cursor` either. |
| `--destructive` | `oklch(0.471 0.169 27)` | `oklch(0.776 0.109 24)` | `danger` | Content whose state is bad. When the host gives `danger` no hue, errors look like ordinary text; that is its choice and is not compensated. |
| `--destructive-foreground` | `oklch(1 0 0)` | `oklch(0.203 0.008 248.2)` | legible on `danger` | No role names text on a `danger` fill, so it is derived from that fill. |
| `--destructive-surface` | `oklch(0.937 0.025 23.6)` | `oklch(0.295 0.044 15.7)` | none | A surface; every host role names text or lines. |
| `--success` | `oklch(0.436 0.096 152.3)` | `oklch(0.786 0.093 153.1)` | `positive` | Content whose state is good. |
| `--success-surface` | `oklch(0.936 0.029 153.3)` | `oklch(0.307 0.042 156.6)` | none | A surface; every host role names text or lines. |
| `--warning` | `oklch(0.448 0.0943 70.6)` | `oklch(0.795 0.1095 81.3)` | `caution` | Content whose state needs attention. |
| `--warning-surface` | `oklch(0.944 0.043 84.6)` | `oklch(0.31 0.041 80.6)` | none | A surface; every host role names text or lines. |
| `--info` | `oklch(0.444 0.101 247.5)` | `oklch(0.785 0.075 243.4)` | none | No role means information; `content` would make it ordinary text. |
| `--info-surface` | `oklch(0.933 0.024 244.1)` | `oklch(0.312 0.046 246.2)` | none | A surface; every host role names text or lines. |
| `--border` | `oklch(0.889 0.013 236.6)` | `oklch(0.352 0.014 244)` | `chrome` | Lines between parts of a surface. |
| `--frame` | `transparent` | `transparent` | none | Not drawn: the fill sets panels apart, and a host colour would bring the edge back. |
| `--popover-border` | `oklch(0.554 0.029 232.1)` | `oklch(0.634 0.018 239.3)` | `chrome` | The edge a surface draws around its content. |
| `--input` | `oklch(0.554 0.029 232.1)` | `oklch(0.634 0.018 239.3)` | `chrome` | The frame of a control. Its fill is `field`, which stays apart from this line. |
| `--ring` | `oklch(0.451 0.0912 233.7)` | `oklch(0.798 0.065 223.2)` | `cursor` | Marks where the keyboard is. |
| `--chart-1` | `oklch(0.449 0.121 254.5)` | `oklch(0.592 0.137 249)` | none | Tells data series apart, which no role means. |
| `--chart-2` | `oklch(0.611 0.1434 53.3)` | `oklch(0.767 0.131 63.9)` | none | Tells data series apart, which no role means. |
| `--chart-3` | `oklch(0.594 0.108 175.2)` | `oklch(0.744 0.1355 168.9)` | none | Tells data series apart, which no role means. |
| `--chart-4` | `oklch(0.623 0.144 308.9)` | `oklch(0.78 0.103 296.1)` | none | Tells data series apart, which no role means. |
| `--chart-5` | `oklch(0.429 0.144 2.3)` | `oklch(0.613 0.157 358.4)` | none | Tells data series apart, which no role means. |
| `--identity-1` | `oklch(0.52 0.13 25)` | `oklch(0.78 0.11 25)` | none | Tells people apart, which no role means. |
| `--identity-1-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | Follows `identity-1`, which takes no role. |
| `--identity-2` | `oklch(0.52 0.11 70)` | `oklch(0.78 0.11 70)` | none | Tells people apart, which no role means. |
| `--identity-2-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | Follows `identity-2`, which takes no role. |
| `--identity-3` | `oklch(0.52 0.13 140)` | `oklch(0.78 0.11 140)` | none | Tells people apart, which no role means. |
| `--identity-3-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | Follows `identity-3`, which takes no role. |
| `--identity-4` | `oklch(0.52 0.09 185)` | `oklch(0.78 0.11 185)` | none | Tells people apart, which no role means. |
| `--identity-4-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | Follows `identity-4`, which takes no role. |
| `--identity-5` | `oklch(0.52 0.1 230)` | `oklch(0.78 0.11 230)` | none | Tells people apart, which no role means. |
| `--identity-5-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | Follows `identity-5`, which takes no role. |
| `--identity-6` | `oklch(0.52 0.13 265)` | `oklch(0.78 0.11 265)` | none | Tells people apart, which no role means. |
| `--identity-6-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | Follows `identity-6`, which takes no role. |
| `--identity-7` | `oklch(0.52 0.13 300)` | `oklch(0.78 0.11 300)` | none | Tells people apart, which no role means. |
| `--identity-7-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | Follows `identity-7`, which takes no role. |
| `--identity-8` | `oklch(0.52 0.13 345)` | `oklch(0.78 0.11 345)` | none | Tells people apart, which no role means. |
| `--identity-8-foreground` | `oklch(0.985 0 0)` | `oklch(0.18 0 0)` | none | Follows `identity-8`, which takes no role. |
| `--inset` | `oklch(0.936 0.009 232.4)` | `oklch(0.269 0.01 242.1)` | as `--muted` | What webtui draws on the ground of a panel, flat gives a tone of its own. |
| `--inset-foreground` | `oklch(0.253 0.023 238)` | `oklch(0.923 0.004 236.5)` | as `--card-foreground` | What webtui draws on the ground of a panel, flat gives a tone of its own. |
| `--field-muted` | `oklch(0.469 0.027 238.2)` | `oklch(0.742 0.016 241.9)` | as `--muted-foreground` | The value of `muted-foreground`, which an inverse bar replaces by its own text colour. |
| `--field-destructive` | `oklch(0.471 0.169 27)` | `oklch(0.776 0.109 24)` | as `--destructive` | The value of `destructive`, which an inverse bar replaces by its own text colour. |

## Radius

| Token | Value | Description |
| --- | --- | --- |
| `--radius` | `0rem` in webtui, `0.25rem` in flat | Base corner radius. Every step below derives from it. |
| `--radius-sm` | `calc(var(--radius) * 0.75)` | Corners of the smallest elements. |
| `--radius-md` | `calc(var(--radius) * 0.75)` | Corners of buttons and form controls. |
| `--radius-lg` | `var(--radius)` | The base radius itself, for panels. |
| `--radius-xl` | `var(--radius)` | Corners of the largest panels. |

## Control sizes

The outer height of single-line controls, the same in both themes. For a coarse pointer each is `2.5rem` (40px). `--control-pad-*` is the padding above and below a line of `1.125rem` in a control of that size, so that one with more or larger text grows.

| Token | Value | Description |
| --- | --- | --- |
| `--control-xs` | `1.5rem` (24px) | The smallest controls. |
| `--control-sm` | `1.75rem` (28px) | Small controls. |
| `--control-md` | `1.75rem` (28px) | Controls of the default size. |
| `--control-lg` | `2rem` (32px) | Large controls. |

## Text sizes

| Token | Size and line height | Description |
| --- | --- | --- |
| `--text-ui` | `0.8125rem` / `1.125rem` | Interface text. |
| `--text-ui-sm` | `0.75rem` / `1.125rem` | Captions, labels and the smallest controls. |
| `--text-entry` | `0.8125rem` / `1.125rem`, coarse pointer: `1rem` / `1.5rem` | Text that is typed. Larger for a coarse pointer, because phones zoom into a field with smaller text. |

## Fonts

| Token | Value | Description |
| --- | --- | --- |
| `--font-sans` | `"JetBrains Mono", monospace` | Interface text. Monospaced on purpose. |
| `--font-mono` | `"JetBrains Mono", monospace` | Code. |

## Animations

| Token | Value | Description |
| --- | --- | --- |
| `--animate-collapsible-down` | `collapsible-panel-down 0.2s ease-out` | Opens a collapsible panel. |
| `--animate-collapsible-up` | `collapsible-panel-up 0.2s ease-out` | Closes a collapsible panel. |

## Host theme

An application drawn inside a host can take its text and line colours from the host. The host sets one `--tx-<role>` variable per role it wants to supply. The roles are those of the [tx theme](https://github.com/fx/tx/blob/main/docs/specs/theming/index.md), and tokens map to them by meaning, not by name.

| Variable | Meaning | Tokens |
| --- | --- | --- |
| `--tx-chrome` | What a surface draws around its content: frame edges, dividers, titles. | `--border`, `--frame` (webtui), `--popover-border`, `--input` |
| `--tx-content` | A surface's own text. | `--foreground`, `--card-foreground`, `--popover-foreground`, `--secondary-foreground`, `--accent-foreground`, `--field-foreground`, `--highlight-foreground` (flat), `--selected-foreground` (flat), `--inset-foreground` |
| `--tx-cursor` | The bar marking the active row. The variable holds the colour of the bar. | `--highlight` (webtui), `--selected` (webtui), `--ring` |
| `--tx-marker` | A glyph that annotates a row rather than belonging to it. | None. Icons here take the colour of the text beside them; no token is only for glyphs. |
| `--tx-muted` | Content de-emphasized relative to `content`. | `--muted-foreground`, `--highlight-muted` (flat), `--selected-muted` (flat), `--field-muted` |
| `--tx-strong` | Content emphasized relative to `content`. | None. Emphasis here is font weight, not a colour. |
| `--tx-positive` | Content whose state is good. | `--success` |
| `--tx-caution` | Content whose state needs attention. | `--warning` |
| `--tx-danger` | Content whose state is bad. | `--highlight-destructive` (flat), `--selected-destructive` (flat), `--destructive`, `--field-destructive` |

- Every variable is optional. A token whose variable is not set keeps its own value.
- Each value is one opaque CSS colour. An empty or invalid value does not count as unset: the tokens that use it become invalid instead of falling back.
- Surfaces do not follow the host, because no role names one. The exception is `--background` in the browser stylesheet, which takes `--tx-background`. With the package stylesheet, a host with a dark theme must also put the `dark` class on the root element; a host with a light theme must not. With the browser stylesheet, the host sets `color-scheme` instead. Some fills do follow, because their token takes a role: `destructive` (`danger`), the thumb of a switch (`content`), and in webtui the bars `highlight` and `selected` (`cursor`).
- Text is drawn on the surfaces listed above, not on the host's own background, unless the host supplies it to the browser stylesheet. Choose text colours that reach 4.5:1 on those too: in the dark mode, `secondary` and `accent` are the lightest, and in flat also `highlight`, `selected` and the surfaces of the statuses.
- `cursor` colours the bars of webtui only where the browser can derive the text on them: black or white, whichever reads better. All text on a bar takes that colour, status colours included. Other browsers keep the bar and the text of the theme.
- Set the variables on the root element. With the package stylesheet, the element that carries `dark` works too. The tokens are resolved there, so a variable set further down has no effect on them.
- With `--tx-danger` set, `--destructive-foreground` becomes black or white, whichever reads better on that colour. Browsers without relative colour syntax keep its own value.
- A `:root` or `.dark` override in the consumer's own CSS still wins over the host. Override a fill and its `-foreground` together.
