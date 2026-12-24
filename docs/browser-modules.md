# Browser modules

`bun run build:browser` builds the library for a page without a bundler: JavaScript modules, one compiled stylesheet and type declarations, in `dist-browser/`. The page needs an import map and React, but no build step and no Tailwind CSS.

| File | Content |
| --- | --- |
| `core.js` | Every component except the charts, with Base UI included |
| `charts.js` | The chart components, and the Recharts parts to use inside them |
| `shared.js` | Code that both modules use. They load it themselves |
| `index.css`, `fonts/` | The stylesheet and the fonts it loads |
| `core.d.ts`, `charts.d.ts` | Types |
| `THIRD-PARTY-LICENSES.txt` | Licences of the packages in the files above |

Serve the files from one directory and keep their names. `core.js` never loads `charts.js`, so a page without a chart does not download it.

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
          "@fx/ui/charts": "/ui/charts.js"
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

Take the Recharts parts from this module, not from another copy of Recharts: chart parts only work with the copy that drew the chart. [`src/browser/charts.ts`](../src/browser/charts.ts) lists them.

## Styles

The stylesheet has the rules the components need and a fixed set of [utility classes](utilities.md) for your own markup. Any other utility class has no effect; write a rule in your own stylesheet instead. The [design tokens](tokens.md) are CSS variables, and you can override the colours and `--radius` in your own `:root` and `.dark` rules. The theme is light unless an ancestor, normally the root element, has the `dark` class.

## Types

`core.d.ts` and `charts.d.ts` import only React's types, from `@types/react`. Point TypeScript at them under the names in the import map:

```json
{
  "compilerOptions": {
    "module": "ESNext",
    "moduleResolution": "bundler",
    "paths": {
      "@fx/ui": ["./ui/core.d.ts"],
      "@fx/ui/charts": ["./ui/charts.d.ts"]
    }
  }
}
```

## Sizes

`browser-size.json` records the size of each file. `bun run size:check` compares the current `dist-browser/` with it and fails when a size differs by more than 1%, so run `bun run build:browser` first. After an intended change, run `bun run size`, which builds and records the sizes, and commit the file.
