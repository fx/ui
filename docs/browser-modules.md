# Browser modules

`bun run build:browser` builds the library for a page without a bundler: JavaScript modules, one compiled stylesheet and type declarations, in `dist-browser/`. The page needs an import map and React, but no build step and no Tailwind CSS.

| File | Content |
| --- | --- |
| `core.js` | Every component and pattern except the charts and `Markdown`, with Base UI included |
| `charts.js` | The chart components, and the Recharts parts to use inside them |
| `markdown.js` | The `Markdown` component with its parser |
| `shared.js` | Code that the modules share. They load it themselves |
| `index.css`, `fonts/` | The stylesheet and the fonts it loads |
| `core.d.ts`, `charts.d.ts`, `markdown.d.ts` | Types |
| `llms.txt` | A reference of every export, utility class and token in plain text |
| `LICENSE` | The licence of the library |
| `THIRD-PARTY-LICENSES.txt` | Licences of the packages in the files above |

Serve the files from one directory and keep their names. No module loads another one except `shared.js`, so a page without a chart or Markdown does not download the code for it.

## Install with tx

[tx](https://github.com/fx/tx) 3.4.0 or a later 3.x can install the built files, so you do not need to build them:

```sh
tx marketplace add fx/ui               # The newest release, from 2.0.0 on
tx marketplace add fx/ui@2.0.0         # One release
tx marketplace add fx/ui@2.0.0-rc.1    # One pre-release
```

Without a version, tx takes the newest release. For a pre-release, name the version.

This adds three plugins. Whatever serves your page finds these files in them:

| Plugin | Module | Types |
| --- | --- | --- |
| `ui` | `core.js` | `core.d.ts` |
| `ui-charts` | `charts.js` | `charts.d.ts` |
| `ui-markdown` | `markdown.js` | `markdown.d.ts` |

`ui` also has [functions for other tx plugins](cells.md), which draw in cells and have nothing to do with a page.

Load `ui-charts` and `ui-markdown` only on a page that uses them. All plugins name the same `index.css`, so link it once. Serve the modules from the same directory, so that they load one copy of `shared.js`. The page still provides [React](#react).

`tx web` is such a server, and brings React and an import map: [Write a tx web face](web-faces.md) builds a page with it.

The files are also in the commit behind each version tag from 2.0.0 on, in `dist-browser/`.

## React

The page provides React 19: `react`, `react/jsx-runtime` and `react-dom` for the library, and `react-dom/client` for the page itself. React publishes no browser modules, so run `bun run build:react`: it builds these four entries into `dist-react/`, where they share one copy of React, and adds a `THIRD-PARTY-LICENSES.txt` for them. Your page may use its own build of React instead if that also shares one copy. Two copies break every component that uses a hook.

## Example

Serve `dist-browser/` as `/ui/` and `dist-react/` as `/react/`.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Example</title>
    <link rel="stylesheet" href="/ui/index.css">
    <script type="importmap" nonce="NONCE">
      {
        "imports": {
          "react": "/react/react.js",
          "react/jsx-runtime": "/react/react-jsx-runtime.js",
          "react-dom": "/react/react-dom.js",
          "react-dom/client": "/react/react-dom-client.js",
          "@fx/ui": "/ui/core.js",
          "@fx/ui/charts": "/ui/charts.js",
          "@fx/ui/markdown": "/ui/markdown.js"
        }
      }
    </script>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" nonce="NONCE">
      import { Button } from '@fx/ui'
      import { createElement } from 'react'
      import { createRoot } from 'react-dom/client'

      const button = createElement(Button, { onClick: () => alert('Hello') }, 'Say hello')
      createRoot(document.getElementById('root')).render(button)
    </script>
  </body>
</html>
```

## Content security policy

The components create no inline `<style>` element, so a strict policy works:

```
Content-Security-Policy: default-src 'none'; script-src 'self' 'nonce-NONCE'; style-src 'self'; font-src 'self'; img-src 'self'
```

An import map is an inline script and needs a nonce or a hash. Make a new random nonce for every response.

## Charts

```js
import { Bar, BarChart, ChartContainer, ChartTooltip, XAxis } from '@fx/ui/charts'
```

Take the Recharts parts from this module, not from another copy of Recharts: chart parts only work with the copy that drew the chart. [`src/charts.ts`](../src/charts.ts) lists them.

## Markdown

```js
import { Markdown } from '@fx/ui/markdown'

createElement(Markdown, { size: 'sm' }, 'Keep it **moist**')
```

It takes [untrusted text](manual/components.md#markdown) and also works where the policy has `require-trusted-types-for 'script'`. The policy above lets `images` show only pictures of your own server; add others to `img-src`.

## Styles

The stylesheet has the rules the components need and a fixed set of [utility classes](utilities.md) for your own markup. Any other utility class has no effect; write a rule in your own stylesheet instead. The [design tokens](tokens.md) are CSS variables, and you can override the colours, the control sizes and `--radius` in your own `:root` rule. Load your stylesheet after `index.css`, because the later of two `:root` rules wins.

## Themes

The stylesheet has two visual themes. `webtui` is the default, and an attribute on the root element of your page selects `flat`:

```html
<html lang="en" data-fx-theme="flat">
```

It works only on that element, and any other value means `webtui`. Set it in the HTML, or in a script in the `<head>`, so that it is there before the first paint. To switch later, change `document.documentElement.dataset.fxTheme`. Whatever is open, typed or focused stays. The [theming guide](manual/theming.md#themes) shows both, and how to override a token for one theme only.

The theme does not depend on light and dark, which follow the colour scheme of the page, as described next.

## Colour scheme

The colours follow the `color-scheme` of your page. The stylesheet never sets it on the root element, and without it the colours are light, unless a `<meta name="color-scheme">` tag says otherwise. The `dark` class alone has no effect.

```css
:root {
  color-scheme: light dark; /* or only one of them */
}
```

To switch between light and dark, set `color-scheme` on the root element. A button can do it like the one below. It reads the value from your stylesheet, so set `color-scheme` there and not only in a `<meta>` tag, which the computed style does not show.

```js
const root = document.documentElement
const systemDark = matchMedia('(prefers-color-scheme: dark)')

modeButton.addEventListener('click', () => {
  const scheme = getComputedStyle(root).colorScheme
  // With both schemes, the system decides
  const dark = scheme.includes('dark') && (!scheme.includes('light') || systemDark.matches)
  root.style.colorScheme = dark ? 'light' : 'dark'
})
```

A strict content security policy allows this, because it sets the style from a script and not with a `style` attribute in the HTML. Set `root.style.colorScheme = ''` to go back to the value in your stylesheet.

If your page switches with a class instead, connect the class to `color-scheme`:

```css
:root { color-scheme: light }
.dark { color-scheme: dark }
```

To override a colour for both schemes, use `light-dark()` instead of a `.dark` rule:

```css
@supports (color: light-dark(red, red)) {
  :root { --card: light-dark(#fafafa, #202020) }
}
```

Without the `@supports` rule, browsers that do not know `light-dark()` would lose the colour.

The page background and text take `--tx-background` and `--tx-foreground` when your page sets them on the root element. Set both together with a matching `color-scheme`, because the other colours still follow that. Your own markup with the class `bg-background` takes the background too. Panels, dialogs, menus and fields keep the surfaces of the theme: set `--card`, `--popover` and `--field` for those. Without `--tx-foreground`, the text takes `--tx-content`; the other `--tx-*` variables work as described under [Host theme](tokens.md#host-theme).

A `--tx-*` variable with a fixed colour, such as `#eee`, keeps it when `color-scheme` changes; a `light-dark()` value follows the change. Where a host around the page, or the page itself, sets fixed colours, switching between light and dark also means setting those variables again on the root element: the ones for text, lines and states too, not only the background.

An element inside the page can have its own `color-scheme`, with three limits:

- Plain text in it, labels, tables and `Prose` included, keeps the colour of the page around it, and it gets no background. Put `class="bg-background text-foreground"` on the element to give it both.
- A popup or dialog follows the `color-scheme` of the place where it is drawn. By default that is the body, which has the root element's `color-scheme` unless it sets its own.
- Fixed colours from `--tx-*` variables stay the same in it, while `light-dark()` values follow it. Setting those variables on the element has no effect, so replace fixed colours by setting the tokens there, such as `--foreground`, `--card-foreground` and `--border`, and `--background` if the page sets `--tx-background`.

Browsers without `light-dark()` use the `dark` class instead: the dark colours apply inside any element that has it, normally the root element, and `--tx-background` and `--tx-foreground` have no effect.

## Types

The `.d.ts` files import only React's types, from `@types/react`. Point TypeScript at them under the names in the import map:

```json
{
  "compilerOptions": {
    "module": "ESNext",
    "moduleResolution": "bundler",
    "paths": {
      "@fx/ui": ["./ui/core.d.ts"],
      "@fx/ui/charts": ["./ui/charts.d.ts"],
      "@fx/ui/markdown": ["./ui/markdown.d.ts"]
    }
  }
}
```

For a [tx web face](web-faces.md#check-the-types), tx prints the same declarations: `core.d.ts` with `tx web types ui`, `charts.d.ts` with `tx web types ui-charts` and `markdown.d.ts` with `tx web types ui-markdown`.

## Sizes

`browser-size.json` records the size of each file. `bun run size:check` compares the current `dist-browser/` with it and fails when a size differs by more than 1%, so run `bun run build:browser` first. After an intended change, run `bun run size`, which builds and records the sizes, and commit the file.
