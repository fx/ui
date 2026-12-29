# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Is

`@fx/ui` — React component library. 38 components built on Base UI primitives, and larger patterns made of them, with Tailwind CSS v4, in two visual themes, each light and dark.

## IMPORTANT: Public Repository Rules

This is a **public open-source repository**. Never introduce references to:
- Private or internal projects, organizations, or repositories (e.g. project codenames, internal app names, private GitHub repos)
- Private registries — this package publishes publicly to GitHub Packages
- Internal planning documents, cross-project audits, or migration plans
- Language like "internal package", "private use", "within the organization"
- Spec numbers or task-tracking files that no longer exist in the repo

All documentation, comments, and commit messages must be written as if for a public open-source audience.

## Commands

```sh
bun install              # Install dependencies
bun run build            # Build library (ESM + CJS + types + CSS)
bun run test             # Run all tests (2764 tests across 87 suites)
bun run test -- button   # Run tests matching "button"
bun run lint             # Lint with Biome
bun run lint:fix         # Lint and auto-fix
bun run typecheck        # Type-check the source, the stories, the Storybook config and the cells
bun run tokens           # Generate both tokens.css files and docs/tokens.md from src/tokens/tokens.ts
bun run tokens:check     # Fail if a generated file is out of date
bun run utilities        # Generate docs/utilities.md from src/browser/utilities.ts
bun run utilities:check  # Fail if it is out of date
bun run llms             # Generate llms.txt from the source, docs/manual/ and docs/cells.md
bun run llms:check       # Fail if it is out of date
bun run build:browser    # Build browser modules and their stylesheet into dist-browser/
bun run build:react      # Build React as browser modules into dist-react/
bun run size             # Build browser modules and record their sizes in browser-size.json
bun run size:check       # Fail if the current dist-browser/ differs from the record by more than 1%
bun run test:browser-types # Type-check a consumer of dist-browser/, and the code in docs/web-faces.md
bun run test:browser     # Build both, then test a plain page in Chromium, Firefox and WebKit
bun scripts/release-build.ts commit <version> # Commit and tag dist-browser/ locally, beside the branch
bun run storybook        # Storybook dev server on port 6006
bun run build-storybook  # Build static Storybook
```

## Architecture

**Build:** Vite 7.x library mode (`vite.config.ts`) outputs ESM + CJS + rolled-up types for three entries: `@fx/ui` (`dist/index.*`), `@fx/ui/charts` (`dist/charts.*`) and `@fx/ui/markdown` (`dist/markdown.*`). `dist/shared.*` holds the code more than one uses; `scripts/shared-chunk.ts` keeps it in one file. `src/styles/*.css` is copied separately to `dist/styles/`. React/react-dom are externalized as peer dependencies.

**Browser build:** `scripts/build-browser.ts` builds `src/core.ts`, `src/charts.ts` and `src/markdown.ts` as browser modules with Base UI bundled and only React external, plus one stylesheet from `src/browser/index.css`. `src/browser/utilities.ts` lists the utility classes the stylesheet always has. Commit `browser-size.json` when a size changes. Components must work under a strict content security policy: no inline `<style>` elements. Playwright tests are `tests/browser/*.pw.ts`; see `docs/browser-modules.md`. `docs/web-faces.md` is a guide whose code `scripts/test-browser-types.mjs` follows: a line with only a path in backticks names the file of the code blocks after it, and a `diff` block edits that file.

**Releases:** `main` never has built files. `.tx/config.json` offers the browser build as the tx plugins `ui`, `ui-charts` and `ui-markdown`. Before a Release Please pull request merges, the workflow tests a build on `release-builds/<version>` and records its commit hash in that pull request. After merge, **Release** verifies the source, publishes the npm package and pushes `ui-v<version>` at the source and `v<version>` at the prepared build. Re-run **Release** to recover a failed publication. Use **Build Tag** for pre-releases. The plugin `ui` also has an `entry`, `src/cells/index.ts`, which tx runs from the source. See `docs/releasing.md`.

**Barrel export:** `src/core.ts` exports everything except the charts and `Markdown`. `src/charts.ts` exports the charts together with the Recharts parts to use inside them, and `src/markdown.ts` exports `Markdown`, whose parser is large. The npm package and the browser build share the lists. `recharts` is an optional peer dependency, so only the chart module may import it, and only `markdown.tsx` may import the parser. Every public component, type, and variant function must be exported from one of the three lists.

**Patterns:** `src/components/patterns/` holds larger blocks that compose the components of `src/components/ui/`: `Page`, `PageSection`, `EmptyState`, `ResourceList`, `ResourceFilters`, `DetailView`, `Timeline`, `Board`, `ResourceTree`, `FormDialog` and `LoadError`. They take data and report events, without fetching, routing or browser storage. `resource.ts` is the shared model: a `ResourceField` array describes an item once for every pattern, and a `ResourceView` is the search, filters and sort order as plain JSON. `field-value.tsx`, `focus.ts`, `followed-link.ts` and `hasContent` in `load-error.tsx` are internal parts that patterns share, not exported. `LoadError` keeps `data-slot="alert"`, which pages may style. `board-moves.ts` holds the moves of a `Board` that are not saved yet. `form-fields.tsx` draws the fields of a `FormDialog` on Base UI's `Form` and `Field`, and holds their types. Patterns draw plain links; `Page` reports the clicks on them through `onNavigate`.

**Cells:** `src/cells/` is the entry of the tx plugin `ui`: functions that take plain data and return tx nodes, or ids in the case of `filter`, for plugins that draw cells. It is in no package and no build. tx fetches only this directory, removes the types and runs the files, so they import each other with `./` and `.ts`, use only syntax that disappears with the types, and have no packages, DOM or `Intl`. It has its own `tsconfig.json`. `api.ts` holds the public types, which plugins copy, so it imports nothing. `index.ts` checks the requests, adds the prefix to click ids and limits the size of results. `list.ts` holds what `table`, `palette` and `markdown` share. `markdown.ts` draws what `markdown-blocks.ts` and `markdown-inline.ts` find. That parser is separate from the one of the `Markdown` component, which is a package, and its tests compare the two. `address.ts` lets only addresses through that tx surely accepts, as tx refuses a whole screen for one that it does not. `measure.ts` measures text exactly as tx does. A result may not have `undefined`, `-0` or half a surrogate pair, and names theme roles, never colours. `tests/cells/` type-checks a plugin against the types of tx; `docs/cells.md` shows its `example.ts`.

**Theming:** `src/tokens/` holds every design token as data: `themes.ts` the colours, corners and control sizes of the two themes, `webtui` (default) and `flat`, and `tokens.ts` what they share. `bun run tokens` generates `src/styles/tokens.css`, `src/browser/tokens.css` and `docs/tokens.md` from them; never edit those three by hand, and commit them with the source change. `src/styles/tokens.css`, imported by `globals.css`, defines oklch CSS variables (`:root` for light, `.dark` for dark) mapped to Tailwind via `@theme inline` blocks using direct `var()` references (color-space agnostic). `data-fx-theme="flat"` on `<html>` selects the second theme, by selectors as weak as `:root`, so that the rules of consumers win. What differs between the themes is the value of a token: a component has one class for each property, and only structure, such as the titles in frames, has rules by theme in `globals.css`. Webtui is grey apart from states, identities and charts. Every pair of text and surface needs a contrast of 4.5:1 and every edge that matters 3:1 in all four combinations, which `src/tokens/__tests__/themes.test.ts` checks. Consumers can override `:root`/`.dark` with any color space. Text and line colours can follow a host theme through `--tx-*` variables: map a token to a role by meaning, and give the reason in the data. The page switches between light and dark itself, with the `.dark` class on `<html>`; there is no provider. In the browser stylesheet the colours follow `color-scheme` instead of `.dark`: `src/browser/tokens.css` holds them as `light-dark()` values, and `src/browser/index.css` needs a rule for every `dark:` class a component uses. `bar-highlight` and `bar-selected` in `globals.css` draw what is highlighted or selected; they carry texts, icons, badges and controls, not surfaces of their own.

**Reference:** `llms.txt` describes every public export for a reader without the source. `bun run llms` makes it from the types and JSDoc in `src/` (`scripts/llms-reference.ts`), sections of the [manual](docs/manual/index.md), `docs/cells.md` with `src/cells/api.ts`, the utility classes and the tokens; commit it with the change. The command fails for a component or function without the description that the component pattern below asks for. `scripts/__tests__/llms-coverage.test.ts` checks separately that the file covers the manual topics and has every export and every function for tx plugins, and the component table of `README.md` every component.

**Path alias:** `@/` maps to `src/` (configured in both `tsconfig.json` and `vite.config.ts`).

## Component Pattern

Every component follows the same structure (see `button.tsx` as reference):

1. Import Base UI primitive (when applicable) + CVA + `mergeClassName` from `@/lib/class-name` for the parts of Base UI, `cn` from `@/lib/utils` for plain elements
2. Define variants with `cva()` if the component has visual variants
3. Define the component as a named function (not `forwardRef` — React 19 ref forwarding)
4. Add `data-slot="component-name"` attribute on the root element
5. Merge classes with `mergeClassName(className, variants({ variant, size }))` on a Base UI part, whose `className` can be a function of its state, and with `cn(variants({ variant, size }), className)` on a plain element. The types do not catch a function passed to `cn`, which drops it: add each new Base UI part to `class-name.test.tsx`
6. Export component, variants, and types as named exports

Every exported component and helper function has a JSDoc description for its users (the `…Variants` functions need none). Keep notes for maintainers out of these descriptions.

**19 components use Base UI primitives**, 19 use plain HTML elements. `render` is the only way to swap the rendered element; plain components that need it use Base UI's `useRender` hook (see `badge.tsx`). Check the existing component to see which pattern applies. `overlay.tsx` is not a component: it holds the portal classes, scrolling and close button that the popups share, and is not exported. `list.tsx` holds what menus, selects and comboboxes share in the same way: the look of options and the frame that joins a list with its trigger. `src/lib/focus.ts` has the outlines of fields, actions and what is clipped, and `src/lib/framed-title.ts` the attributes and the measurement that put a title into the top line of its frame in webtui (`data-on-frame`) once it fits there; until then it is in the flow.

**`Markdown`** renders the parser's syntax tree to React elements. It finds bare links itself, in the texts of the tree, because the parser's extension for them is slow on hostile text. The matches of `linkPatterns` are found there too. It never makes HTML, and it checks every address against a list of allowed schemes. Its root is a `Prose` and keeps `data-slot="prose"`, which the styles need.

## Testing Pattern

Tests live in `src/components/ui/__tests__/[component].test.tsx`, and those of patterns in `src/components/patterns/__tests__/`. Pattern:
- Import from `@testing-library/react` and `vitest`
- Test: renders, has `data-slot`, applies variants, merges className, forwards ref, handles disabled/interactive states
- Vitest globals are enabled (`describe`, `it`, `expect` available without import, but convention is to import them)
- Test setup: `src/test-setup.ts` imports `@testing-library/jest-dom/vitest`

## Stories Pattern

Stories live alongside components at `src/components/ui/[component].stories.tsx`, and alongside patterns. CSF3 format with `Meta<typeof Component>` and `StoryObj<typeof Component>`, imported from `@storybook/react-vite`. Organized by category: Foundation, Form, Container, Overlay, Complex, Patterns.

**Every component and pattern MUST have a corresponding Storybook story.** When adding a new component, always create its story file. When modifying a component's API or visual behavior, update its story to reflect the changes.

## Code Style

- **Biome** (not ESLint/Prettier): 2-space indent, single quotes, semicolons as needed, 100 char line width
- `cn()` utility wraps `clsx` + `tailwind-merge` for deduped class merging
- Named function declarations (not arrow functions) for components
- `lucide-react` for internal component icons only
- TypeScript strict mode with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`

## Husky

Husky v9 — `.husky/pre-commit` does NOT need a shebang. It runs `npx lint-staged` which applies Biome to staged files.

## Task Tracking

**You MUST load the `/project-management` skill before creating, modifying, or completing any task.** It owns all task-tracking rules and knows where tasks belong. Do not manage tasks without it.
