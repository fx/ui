<!-- Generated from src/tokens/tokens.ts by `bun run tokens`. Do not edit. -->

# Design tokens

Every token is a CSS variable. Consumers can override the colours and `--radius` in their own `:root` and `.dark` rules, and the radius steps, fonts and animations in an `@theme inline` block. Load the `:root` and `.dark` rules after the library stylesheet, because the later rule wins. Tailwind utilities such as `bg-card`, `rounded-md`, `font-mono` and `animate-collapsible-down` use them.

This page describes the package stylesheet, where the `dark` class selects the dark values. In the stylesheet of the browser modules `color-scheme` selects them, and the page can also supply its background; see [Colour scheme](browser-modules.md#colour-scheme).

## Colours

The values shown apply when the host sets no `--tx-*` variable. "Host role" is the role a token follows when the host does; see [Host theme](#host-theme).

| Token | Light | Dark | Description | Host role | Why |
| --- | --- | --- | --- | --- | --- |
| `--background` | `oklch(1 0 0)` | `oklch(0.145 0 0)` | The page behind everything. | none | A surface; every host role names text or lines. |
| `--foreground` | `oklch(0.145 0 0)` | `oklch(0.985 0 0)` | Default text. | `content` | The page's own text. |
| `--card` | `oklch(1 0 0)` | `oklch(0.205 0 0)` | Cards, alerts and other raised panels. | none | A surface; every host role names text or lines. |
| `--card-foreground` | `oklch(0.145 0 0)` | `oklch(0.985 0 0)` | Text on `card`. | `content` | The card's own text. |
| `--popover` | `oklch(1 0 0)` | `oklch(0.145 0 0)` | Popovers, menus and select lists. | none | A surface; every host role names text or lines. |
| `--popover-foreground` | `oklch(0.145 0 0)` | `oklch(0.985 0 0)` | Text on `popover`. | `content` | The popover's own text. |
| `--primary` | `oklch(0.205 0 0)` | `oklch(0.922 0 0)` | Fill of the main action and of checked controls. | none | A fill for the main action, not emphasized text, so `strong` does not fit. |
| `--primary-foreground` | `oklch(0.985 0 0)` | `oklch(0.205 0 0)` | Text on `primary`. | none | Follows `primary`, which takes no role; `content` would vanish on it. |
| `--secondary` | `oklch(0.97 0 0)` | `oklch(0.269 0 0)` | Fill of less prominent actions and badges. | none | A surface; every host role names text or lines. |
| `--secondary-foreground` | `oklch(0.205 0 0)` | `oklch(0.985 0 0)` | Text on `secondary`. | `content` | Ordinary text on a neutral surface. |
| `--muted` | `oklch(0.97 0 0)` | `oklch(0.269 0 0)` | Quiet background for tracks, code blocks and table footers. | none | A surface. The `muted` role is text: `muted-foreground` takes it. |
| `--muted-foreground` | `oklch(0.556 0 0)` | `oklch(0.708 0 0)` | Secondary text: descriptions, placeholders, captions. | `muted` | De-emphasized text. The role's exact colour is used, not a mix, so the host's choice stands; on `muted` and `accent` the default tx theme gives 4.38:1, just above the 4.34:1 of the light theme here. |
| `--accent` | `oklch(0.97 0 0)` | `oklch(0.269 0 0)` | Background of the hovered or highlighted item. | none | Marks the active row, but `cursor` is an inverted bar, and muted text, icons and shortcuts are drawn on this and would be unreadable. |
| `--accent-foreground` | `oklch(0.205 0 0)` | `oklch(0.985 0 0)` | Text on `accent`. | `content` | Ordinary text on a neutral surface. |
| `--destructive` | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` | Errors and destructive actions, as text and as a fill. | `danger` | Content whose state is bad. When the host gives `danger` no hue, errors look like ordinary text; that is its choice and is not compensated. |
| `--destructive-foreground` | `oklch(0.985 0 0)` | `oklch(0.145 0 0)` | Text on `destructive`. | legible on `danger` | No role names text on a `danger` fill, so it is derived from that fill. |
| `--border` | `oklch(0.922 0 0)` | `oklch(1 0 0 / 10%)` | Borders and dividers. | `chrome` | Frame edges and dividers. |
| `--input` | `oklch(0.922 0 0)` | `oklch(1 0 0 / 15%)` | Borders of form controls, and the track of an unchecked switch. | `chrome` | The frame of a control. It also fills the unchecked switch track, where the position of the thumb still shows the state. |
| `--ring` | `oklch(0.708 0 0)` | `oklch(0.556 0 0)` | Focus indicator. | `cursor` | Marks where the keyboard is. |
| `--chart-1` | `oklch(0.646 0.222 41.116)` | `oklch(0.488 0.243 264.376)` | First chart series. | none | Tells data series apart, which no role means. |
| `--chart-2` | `oklch(0.6 0.118 184.704)` | `oklch(0.696 0.17 162.48)` | Second chart series. | none | Tells data series apart, which no role means. |
| `--chart-3` | `oklch(0.398 0.07 227.392)` | `oklch(0.769 0.188 70.08)` | Third chart series. | none | Tells data series apart, which no role means. |
| `--chart-4` | `oklch(0.828 0.189 84.429)` | `oklch(0.627 0.265 303.9)` | Fourth chart series. | none | Tells data series apart, which no role means. |
| `--chart-5` | `oklch(0.769 0.188 70.08)` | `oklch(0.645 0.246 16.439)` | Fifth chart series. | none | Tells data series apart, which no role means. |
| `--identity-1` | `oklch(0.52 0.13 25)` | `oklch(0.78 0.11 25)` | Red accent for a person or other identity. | none | Tells people apart, which no role means. |
| `--identity-1-foreground` | `oklch(0.985 0 0)` | `oklch(0.145 0 0)` | Text on `identity-1`. | none | Follows `identity-1`, which takes no role. |
| `--identity-2` | `oklch(0.52 0.13 70)` | `oklch(0.78 0.11 70)` | Amber accent for a person or other identity. | none | Tells people apart, which no role means. |
| `--identity-2-foreground` | `oklch(0.985 0 0)` | `oklch(0.145 0 0)` | Text on `identity-2`. | none | Follows `identity-2`, which takes no role. |
| `--identity-3` | `oklch(0.52 0.13 140)` | `oklch(0.78 0.11 140)` | Green accent for a person or other identity. | none | Tells people apart, which no role means. |
| `--identity-3-foreground` | `oklch(0.985 0 0)` | `oklch(0.145 0 0)` | Text on `identity-3`. | none | Follows `identity-3`, which takes no role. |
| `--identity-4` | `oklch(0.52 0.13 185)` | `oklch(0.78 0.11 185)` | Teal accent for a person or other identity. | none | Tells people apart, which no role means. |
| `--identity-4-foreground` | `oklch(0.985 0 0)` | `oklch(0.145 0 0)` | Text on `identity-4`. | none | Follows `identity-4`, which takes no role. |
| `--identity-5` | `oklch(0.52 0.13 230)` | `oklch(0.78 0.11 230)` | Sky blue accent for a person or other identity. | none | Tells people apart, which no role means. |
| `--identity-5-foreground` | `oklch(0.985 0 0)` | `oklch(0.145 0 0)` | Text on `identity-5`. | none | Follows `identity-5`, which takes no role. |
| `--identity-6` | `oklch(0.52 0.13 265)` | `oklch(0.78 0.11 265)` | Blue accent for a person or other identity. | none | Tells people apart, which no role means. |
| `--identity-6-foreground` | `oklch(0.985 0 0)` | `oklch(0.145 0 0)` | Text on `identity-6`. | none | Follows `identity-6`, which takes no role. |
| `--identity-7` | `oklch(0.52 0.13 300)` | `oklch(0.78 0.11 300)` | Purple accent for a person or other identity. | none | Tells people apart, which no role means. |
| `--identity-7-foreground` | `oklch(0.985 0 0)` | `oklch(0.145 0 0)` | Text on `identity-7`. | none | Follows `identity-7`, which takes no role. |
| `--identity-8` | `oklch(0.52 0.13 345)` | `oklch(0.78 0.11 345)` | Pink accent for a person or other identity. | none | Tells people apart, which no role means. |
| `--identity-8-foreground` | `oklch(0.985 0 0)` | `oklch(0.145 0 0)` | Text on `identity-8`. | none | Follows `identity-8`, which takes no role. |

## Radius

| Token | Value | Description |
| --- | --- | --- |
| `--radius` | `0rem` | Base corner radius. Square by default; every step below derives from it. |
| `--radius-sm` | `calc(var(--radius) - 4px)` | Corners of the smallest elements. |
| `--radius-md` | `calc(var(--radius) - 2px)` | Corners of buttons and form controls. |
| `--radius-lg` | `var(--radius)` | The base radius itself. |
| `--radius-xl` | `calc(var(--radius) + 4px)` | Corners of the largest panels. |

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
| `--tx-chrome` | What a surface draws around its content: frame edges, dividers, titles. | `--border`, `--input` |
| `--tx-content` | A surface's own text. | `--foreground`, `--card-foreground`, `--popover-foreground`, `--secondary-foreground`, `--accent-foreground` |
| `--tx-cursor` | The bar marking the active row. The variable holds the colour of the bar. | `--ring` |
| `--tx-marker` | A glyph that annotates a row rather than belonging to it. | None. Icons here take the colour of the text beside them; no token is only for glyphs. |
| `--tx-muted` | Content de-emphasized relative to `content`. | `--muted-foreground` |
| `--tx-strong` | Content emphasized relative to `content`. | None. Emphasis here is font weight, not a colour. |
| `--tx-positive` | Content whose state is good. | None. There is no success colour here. |
| `--tx-caution` | Content whose state needs attention. | None. There is no warning colour here. |
| `--tx-danger` | Content whose state is bad. | `--destructive` |

- Every variable is optional. A token whose variable is not set keeps its own value.
- Each value is one opaque CSS colour. An empty or invalid value does not count as unset: the tokens that use it become invalid instead of falling back.
- Surfaces do not follow the host, because no role names one. The exception is `--background` in the browser stylesheet, which takes `--tx-background`. With the package stylesheet, a host with a dark theme must also put the `dark` class on the root element; a host with a light theme must not. With the browser stylesheet, the host sets `color-scheme` instead. Three small fills do follow, because their token takes a role: the `destructive` fill (`danger`), the track of an unchecked switch (`chrome`) and the inverse avatar (`content`).
- Text is drawn on the surfaces listed above, not on the host's own background, unless the host supplies it to the browser stylesheet. Choose text colours that reach 4.5:1 on those too: in the dark theme, `muted`, `secondary` and `accent` are the lightest.
- Set the variables on the root element. With the package stylesheet, the element that carries `dark` works too. The tokens are resolved there, so a variable set further down has no effect on them.
- With `--tx-danger` set, `--destructive-foreground` becomes black or white, whichever reads better on that colour. Browsers without relative colour syntax keep its own value.
- A `:root` or `.dark` override in the consumer's own CSS still wins over the host. Override a fill and its `-foreground` together.
