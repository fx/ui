# @fx/ui

React components and screen patterns built on Base UI and Tailwind CSS v4, with two visual themes that each support light and dark mode.

[Documentation site](https://ui.fx.gd/) · [Manual](https://github.com/fx/ui/blob/main/docs/manual/index.md) · [Public API reference (llms.txt)](https://github.com/fx/ui/blob/main/llms.txt)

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

Create a Tailwind CSS entrypoint, for example `src/index.css`. Adjust the source paths if your layout differs. The last line includes the classes used by the compiled library.

```css
@import '@fx/ui/styles/globals.css' source(none);

@source './';
@source '../index.html';
@source '../node_modules/@fx/ui/dist/*.js';
```

Import the stylesheet in your app entry and render a component.

```tsx
import { Button } from '@fx/ui'
import './index.css'

export default function App() {
  return <Button>Save changes</Button>
}
```

See [the setup guide](https://github.com/fx/ui/blob/main/docs/manual/getting-started.md#setup) for PostCSS, browser modules, typography, and animations. The [theming guide](https://github.com/fx/ui/blob/main/docs/manual/theming.md) covers theme selection and colour modes.

## Components

[llms.txt](https://github.com/fx/ui/blob/main/llms.txt) describes every export in one plain-text file: each component with its props, the types, functions, utility classes and tokens. It is also in the npm package and beside the browser modules.

| Category | Components |
|---|---|
| **Foundation** | Button, Badge, Input, Textarea, Label, Skeleton, Separator, Avatar, Prose, TextLink, CopyButton, CommandBlock, TextBlock |
| **Form** | Checkbox, Switch, Select, Combobox, Slider, Toggle, ToggleGroup, Progress, DateRangeFields |
| **Container** | Card, Alert, Table, Collapsible, ClampedContent, Comment |
| **Overlay** | Dialog, ConfirmDialog, Sheet, Popover, Tooltip, DropdownMenu |
| **Complex** | Toast, Chart (from `@fx/ui/charts`), Markdown (from `@fx/ui/markdown`), Thread |
| **Patterns** | Page, PageSection, ResourceList, ResourceFilters, DetailView, Timeline, Board, ResourceTree, FormDialog, EmptyState, LoadError |

## Development

Use Bun for repository dependencies and the lockfile.

```sh
bun install
bun run build
bun run test
bun run lint
bun run storybook
```

See the [development guide](https://github.com/fx/ui/blob/main/docs/manual/development.md) for generated references and package verification.

## License

[MIT](https://github.com/fx/ui/blob/main/LICENSE)
