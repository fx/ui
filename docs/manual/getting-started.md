# Getting started

## Stack

- **React 19** — UI framework
- **Base UI** — Unstyled accessible primitives
- **Tailwind CSS v4** — Utility-first styling with `@theme inline`
- **CVA** — Class variance authority for component variants
- **Vite 7.x** — Library-mode build with `vite-plugin-dts`
- **Bun** — Runtime and package manager
- **Biome** — Linting and formatting
- **Vitest** — Unit testing with Testing Library

## Installation

The package is on [GitHub Packages](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry), which asks for a personal access token (classic) with `read:packages` even for public packages; fine-grained tokens do not work. Put the registry and the token in your `.npmrc`, with the token in an environment variable:

```ini
@fx:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

```sh
bun add @fx/ui react react-dom
bun add --dev tailwindcss @tailwindcss/vite
```

It needs React 19 and Tailwind CSS v4. With Vite, add its plugin beside those that you have:

```ts
// vite.config.ts
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [tailwindcss()],
})
```

## Setup

@fx/ui ships a `globals.css` that includes Tailwind CSS v4, theme tokens, and base styles. Consumer projects need a small CSS entrypoint to integrate it properly.

### 1. Create your app CSS entrypoint

Create a CSS file (e.g. `src/index.css`) with the following:

```css
@import '@fx/ui/styles/globals.css' source(none);

/* Scan the app's source files and root HTML; add or adjust paths to cover
   all templates and source files in your project. Paths are relative to this CSS file. */
@source './';
@source '../index.html';

/* Required: tell Tailwind to scan @fx/ui's compiled ESM files for utility
   classes (bg-primary, text-muted-foreground, etc.). Without this,
   utilities used only inside pre-compiled components are never generated.
   The pattern includes charts.js and markdown.js, the files behind
   @fx/ui/charts and @fx/ui/markdown. */
@source '../node_modules/@fx/ui/dist/*.js';
```

### 2. Import it in your app entry

```tsx
// src/main.tsx
import './index.css'
```

> **Why not just `import '@fx/ui/styles/globals.css'` directly?** The imported stylesheet supplies the theme tokens, but Tailwind also needs to scan the compiled component classes. Use the entrypoint above to include those classes and your application's sources.

> Process this CSS with Tailwind; importing it as plain browser CSS does not compile its directives. Theme tokens, typography, fonts, and animation utilities are registered by the shared stylesheet. The `@source` directive includes the compiled component classes.

### 3. Use components

```tsx
import { Button } from '@fx/ui'

export default function App() {
  return <Button variant="default">Click me</Button>
}
```

### Tailwind CSS plugin

Once `@tailwindcss/vite` is in `vite.config.ts`, as shown under Installation, it processes the CSS. No other Tailwind configuration is needed. For a build with PostCSS, [install and register its plugin](https://tailwindcss.com/docs/installation/using-postcss) instead.

### Typography (prose classes)

`globals.css` registers `@tailwindcss/typography`, so consumers get the
`prose`, `prose-sm`, `prose-lg`, `prose-invert`, etc. classes for free —
useful for rendering Markdown, articles, or any rich-text block. The plugin
ships as a regular dependency of `@fx/ui`, so no extra install is needed.

### Animation utilities

`globals.css` imports `tw-animate-css`, so consumers get the enter/exit
utilities — `animate-in`, `animate-out`, `fade-in`, `zoom-in-95`,
`slide-in-from-top-2`, and friends — for free. It ships as a regular
dependency of `@fx/ui`, so no extra install is needed.

`Collapsible` does not use them: `globals.css` defines its own
`collapsible-panel-down`/`collapsible-panel-up` keyframes against Base UI's
`--collapsible-panel-height`, because the versions bundled with
`tw-animate-css` target Radix, Bits, and Reka variables instead.

## Without a bundler

The library also builds as browser modules with one compiled stylesheet, for a plain HTML page with an import map. The page needs no bundler and no Tailwind CSS. [docs/browser-modules.md](https://github.com/fx/ui/blob/main/docs/browser-modules.md) explains how to build and use them, and [docs/web-faces.md](https://github.com/fx/ui/blob/main/docs/web-faces.md) how to write a web face for [tx](https://github.com/fx/tx) with them.

## Cells for tx plugins

A [tx](https://github.com/fx/tx) plugin draws its screen in cells of text. The plugin `ui` of this repository has functions for that too, without React: plain data in, one tx node or a list of ids out, in the colours of the tx theme.

- `tabs` draws tabs in one row and marks the active one.
- `wrap` breaks text into lines.
- `keyHints` draws keys with what they do.
- `table` draws rows in columns, with a head, an active row and scrolling.
- `filter` finds the items that match a query, the best first.
- `palette` draws the query and those items.
- `markdown` draws Markdown, with lists, tables and links.

[docs/cells.md](https://github.com/fx/ui/blob/main/docs/cells.md) explains how to install and call them. They are not in the npm package.
