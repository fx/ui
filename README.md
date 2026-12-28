# @fx/ui

React component library built on Base UI primitives and Tailwind CSS v4, in two visual themes, each light and dark.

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

## Composing with `render`

Pass an element to `render` to replace the element that a component renders. The component gives it its props, classes, event handlers and `ref`. Handlers and refs on your element work too, and its other props win. `Button`, `Badge`, `TextLink` and every trigger accept it. For example, a dialog trigger that looks like a `Button`:

```tsx
import { Button, Dialog, DialogContent, DialogTitle, DialogTrigger } from '@fx/ui'

<Dialog>
  <DialogTrigger render={<Button variant="outline" />}>Edit plant</DialogTrigger>
  <DialogContent>
    <DialogTitle>Edit plant</DialogTitle>
  </DialogContent>
</Dialog>
```

Buttons and triggers expect a native `<button>`. Set `nativeButton={false}` when you render anything else, such as a link:

```tsx
<Button nativeButton={false} render={<a href="/plants" />}>All plants</Button>
```

This link looks like a button, and assistive technology announces it as one. To keep it a link there too, style the link instead: `<a href="/plants" className={buttonVariants()}>`. `Badge`, `TextLink` and `TooltipTrigger` add no button role and do not need `nativeButton`. `DropdownMenuSubTrigger` is the reverse of the others: it renders a `<div>` and needs `nativeButton` only when you render a real button, as in `<DropdownMenuSubTrigger nativeButton render={<Button />}>`.

The classes of your element and of the component are joined. On a plain element, conflicts between Tailwind classes are not resolved: `render={<a className="px-0" />}` does not reliably replace the component's own padding. Put a class that overrides a style on the component itself, where it replaces the conflicting one: `<Badge className="px-0" render={<a href="/plants" />}>`.

## Design tokens

Colours, sizes, radius, fonts and animations are CSS variables. Override the colours, the control sizes and `--radius` in your own `:root` and `.dark` rules. [docs/tokens.md](https://github.com/fx/ui/blob/main/docs/tokens.md) lists every token with its values in each theme.

### Themes

There are two visual themes, and each has light and dark colours:

- `webtui`, the default: monochrome, with square corners and thin frames. Short titles stand in the top line of their frame, and what is highlighted or selected is an inverse bar.
- `flat`: filled panels with small corners and a blue accent. What is highlighted has a tone and a line around it, and what is selected a tone and a mark.

Set `data-fx-theme` on the `<html>` element to choose one:

```html
<html lang="en" data-fx-theme="flat">
```

The attribute works only there. Without it, or with any value but `flat`, the page has `webtui`. It is independent of light and dark, needs no script or provider, and is the same for the npm package and the [browser modules](https://github.com/fx/ui/blob/main/docs/browser-modules.md#themes). As a part of the HTML it is there before the first paint.

To switch at run time, change the attribute. Open dialogs and lists, the focus and what is typed stay as they are:

```ts
document.documentElement.dataset.fxTheme = 'flat'
delete document.documentElement.dataset.fxTheme // webtui again
```

The library stores no choice. If your page does, read it in a script in the `<head>`, like the one for the dark class [below](#light-and-dark), so that the page does not flash in the other theme:

```html
<script>
  try {
    const look = localStorage.getItem('look')
    if (look) document.documentElement.dataset.fxTheme = look
  } catch {} // Storage is blocked
</script>
```

Your own `:root` and `.dark` rules win over both themes. For values of one theme only, keep the selector as weak as those of the library, so that a `.dark` rule after it still wins:

```css
:root:where([data-fx-theme='flat']) { --primary: #6b21a8; }
.dark:where(:root[data-fx-theme='flat'], :root[data-fx-theme='flat'] *) { --primary: #d8b4fe; }
```

A bar behind something highlighted or selected is for texts, icons, badges and controls. Cards, alerts and other surfaces of their own belong outside it.

### Light and dark

The page switches between light and dark itself: the dark colours apply while the `dark` class is on the `<html>` element. Set `color-scheme` with it in your CSS entrypoint, so that scrollbars and native controls match:

```css
:root {
  color-scheme: light;
}
.dark {
  color-scheme: dark;
}
```

This script follows the system preference until the user makes a choice, and stores that choice if the browser allows it. Put it in the `<head>` of your HTML and not in your bundle, so that it runs before the first paint and the page does not flash in the wrong colours:

```html
<script>
  const systemDark = matchMedia('(prefers-color-scheme: dark)')

  let choice = 'system' // or 'light' or 'dark'
  try {
    choice = localStorage.getItem('mode') ?? choice
  } catch {} // Storage is blocked

  function applyMode() {
    const dark = choice === 'dark' || (choice !== 'light' && systemDark.matches)
    document.documentElement.classList.toggle('dark', dark)
  }

  function setMode(next) {
    choice = next
    applyMode()
    try {
      localStorage.setItem('mode', next)
    } catch {}
  }

  systemDark.addEventListener('change', applyMode)
  applyMode()
</script>
```

A button then calls `window.setMode('dark')`. The [browser stylesheet](https://github.com/fx/ui/blob/main/docs/browser-modules.md#colour-scheme) follows `color-scheme` instead of the class.

### Following a host theme

Colours of text and lines, and the bars of webtui, can come from the theme of the application around yours. The host sets a variable per role of the [tx theme](https://github.com/fx/tx/blob/main/docs/specs/theming/index.md); a role it leaves out keeps the value from this library. For example, a dark host, with the `dark` class on the root element:

```css
:root {
  --tx-content: #d4d4d4; /* text */
  --tx-muted: #9a9a9a; /* secondary text */
  --tx-chrome: #8a8a8a; /* borders */
  --tx-cursor: #d4d4d4; /* focus outline, and the bars of webtui */
  --tx-positive: #98c379; /* good states */
  --tx-caution: #e5c07b; /* states that need attention */
  --tx-danger: #e06c75; /* errors and destructive actions */
}
```

- Set them on the root element, or on the element that carries the `dark` class.
- Backgrounds do not follow the host, except the destructive fill, the thumb of a switch and, in the webtui theme, the bars behind highlighted and selected items. Add the `dark` class to the root element when the host theme is dark, and leave it off when it is light.
- Pick text colours that are readable on this library's surfaces, not only on the host's background. Status colours stand on surfaces of their own, such as `--success-surface`, which stay those of the theme.
- Give each variable one opaque CSS colour, or do not set it. An empty or invalid value does not fall back.
- Your own `:root` and `.dark` overrides still win.

### Right to left

The components follow `dir="rtl"` of the page. Submenus and the arrow keys follow the `DirectionProvider` of Base UI instead, so wrap your app in it too. Add `@base-ui/react` to your dependencies, in the version that this package uses:

```tsx
import { DirectionProvider } from '@base-ui/react/direction-provider'

<DirectionProvider direction="rtl">
  <App />
</DirectionProvider>
```

The browser modules do not have this provider.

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

### Patterns

Patterns are larger blocks made of the components: whole parts of a screen that lists and shows things. They take data and report what the user does. Fetching, routing and storing stay in your code.

Describe your items once, as a list of fields, and give it to every pattern that shows them:

```tsx
import { Button, Page, type ResourceField, ResourceList } from '@fx/ui'

interface Plant {
  id: number
  name: string
  status: 'seedling' | 'growing'
  bed: { name: string } | null
  planted: Date
}

const fields: ResourceField<Plant>[] = [
  { id: 'name', label: 'Name' },
  {
    id: 'status',
    label: 'Status',
    filter: true,
    options: [
      { value: 'seedling', label: 'Seedling' },
      { value: 'growing', label: 'Growing' },
    ],
  },
  { id: 'bed', label: 'Bed', filter: true, value: (plant) => plant.bed?.name },
  { id: 'planted', label: 'Planted', search: false },
]

function Plants({ plants, navigate }: { plants: Plant[]; navigate: (href: string) => void }) {
  return (
    <Page
      title="Plants"
      actions={<Button>New plant</Button>}
      onNavigate={(href, event) => {
        event.preventDefault()
        navigate(href)
      }}
    >
      <ResourceList
        label="plants"
        items={plants}
        fields={fields}
        itemHref={(plant) => `/plants/${plant.id}`}
      />
    </Page>
  )
}
```

**Fields.** `id` names a property of the item. For anything else, such as a nested object, `value` returns what to show: text, a number, a boolean, a `Date` or a list of texts. `render` only changes how it looks. `options` gives the possible values labels and an order, `filter` offers a filter, and `sort`, `search` and `hidden` control the rest. `filter` and `sort` only decide which controls are there: a view can use any field. The first visible field is the title of the item, which `itemHref` makes a link, so its `render` must not return a link then.

By default a filter is a menu with check marks. With `single` it allows one value and offers "Any", and with `search` it has a search in its menu, for fields with many values:

```tsx
const fields: ResourceField<Plant>[] = [
  { id: 'status', label: 'Status', filter: { single: true } },
  { id: 'name', label: 'Name', filter: { search: true } },
]
```

In a `ResourceList` the title takes the spare width and wraps, and the other columns are as wide as their content. Two settings, which the other patterns ignore, change this. `longText` cuts a long text to one line with `'cut'`, or wraps it with `'wrap'`. `width: 'content'` keeps a column to its content: the spare width goes to the first visible column without it, and if all have it, the columns share it.

Outside the column with the spare width, a text that is cut or wraps is at most `12rem` wide. To give a long text more room, let its column have the spare width: set `width: 'content'` on the visible columns before it.

```tsx
const fields: ResourceField<Plant>[] = [
  { id: 'id', label: 'Id', width: 'content' },
  // Takes the spare width.
  { id: 'name', label: 'Name', longText: 'wrap' },
  { id: 'bed', label: 'Bed', longText: 'cut', value: (plant) => plant.bed?.name },
]
```

Screen readers get all of a cut text. For everyone else show it elsewhere, such as on the page of the item, or use `'wrap'`. What `render` returns must be able to wrap or be cut. Use `'cut'` for text or a single link, and give a link of your own `className="block truncate"`. On narrow screens the table still scrolls sideways.

**Page.** The `<main>` element with an `h1`; `render` swaps the element. `areas`, `breadcrumbs` and `navigation` are lists of `{ label, href, current }`. `areas` links to the parts of the whole app, above everything else, and is the same on every page; `current` marks the part that the page belongs to. `navigation` links to the views of this one page, below its title. `areasLabel` and `navigationLabel` name the two for screen readers, "App" and "Views" by default. `width` is `narrow`, `default` or `full`. `PageSection` is a region with an `h2` inside it, in a panel of its own. An `EmptyState` directly in it has no other frame.

**Links.** All links are plain `<a href>`. `onNavigate` connects them to your router: it gets every plain click on a relative link in the page, also in its popups. Call `event.preventDefault()` if you handle the click. It does not see clicks with a modifier key, or on links with a scheme or host, a `download` or another `target`. After you change the screen, move the focus to it, for example with a `ref` and `tabIndex={-1}` on `Page`.

**DetailView.** The visible fields of one item as a list of properties, with your content beside it, or below it where space is short:

```tsx
<Page title={plant.name} breadcrumbs={[{ label: 'Plants', href: '/plants' }]}>
  <DetailView item={plant} fields={fields.slice(1)}>
    <PageSection title="Notes">…</PageSection>
  </DetailView>
</Page>
```

`fields.slice(1)` leaves out the title, which the page shows already. The layout follows the space the view has, not the window, so it also fits in a `Sheet`.

**Timeline.** Comments and events in one list, in the order you give:

```tsx
<Timeline
  label="Notes"
  entries={[
    { kind: 'event', id: 1, author: ada, time: plant.planted, text: 'planted it' },
    {
      kind: 'comment',
      id: 1,
      author: ada,
      time: note.created,
      body: note.text,
      actions: <Button size="xs" variant="ghost" onClick={removeNote}>Remove</Button>,
      replies: [{ kind: 'comment', id: 2, author: grace, time: reply.created, body: reply.text }],
    },
    {
      kind: 'event',
      id: 2,
      author: grace,
      time: move.time,
      text: 'moved it',
      details: <p>From <b>South bed</b> to <b>North bed</b></p>,
    },
  ]}
>
  <NoteForm />
</Timeline>
```

`author` is `{ id, name }` and can be left out; the `id` gives a colour that stays the same everywhere. An `id` is unique among the entries of its kind, also as text: not both `1` and `'1'`. Text wraps, and content that is wide by nature, such as a table, brings its own scrolling. [`Markdown`](#markdown) does, so it fits as a `body`. Times of the last week read like "2d ago", older ones as a date. `highlighted` draws a ring around a comment, such as one that a link points to. The children stay below the entries in every state, so a form there keeps its text while the entries load, fail or change.

The `details` of an event stand below its text. The `replies` of a comment are comments too, so they can have replies of their own; each `id` is unique among the replies to the same comment. A button below the comment shows their number and folds them. They are open at first; `defaultFolded` on the comment hides them. A reply that is or becomes `highlighted` opens every comment it is in. Folded replies stay in the page, so a form in one keeps its text.

The time of a comment with an `href` is a link, and `elementId` is the `id` of its element. `foldEntries` and `foldReplies` hide the middle of a long list behind a button such as "Show 12 more replies", if that hides at least 3; `foldReplies` applies to every list of replies. To open a link to a comment, mark that comment as `highlighted`, which also opens the lists it is hidden in, then scroll to it and focus it in an effect that runs again once the entries are loaded. Here the `id` of a note is a number, and unique among all notes of the page, replies included:

```tsx
/**
 * The `target` is the part of the address after the `#`, decoded, from your router. `visit` is a
 * number that grows with each click on a link to a note, also one to the same note again.
 * `isLoaded` stays true while the notes load again.
 */
function PlantNotes({ plant, notes = [], isLoaded, target, visit }: PlantNotesProps) {
  useEffect(() => {
    if (!isLoaded) return
    // A router may scroll to the top after it changed the page, which can be later than this effect
    const frame = requestAnimationFrame(() => {
      const note = document.getElementById(target)
      note?.scrollIntoView({ block: 'center' })
      note?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [plant.id, target, visit, isLoaded])

  const toComment = (note: Note): TimelineComment => ({
    kind: 'comment',
    id: note.id,
    time: note.created,
    body: note.text,
    elementId: `note-${note.id}`,
    href: `#note-${note.id}`,
    highlighted: target === `note-${note.id}`,
    replies: note.replies.map(toComment),
  })
  return (
    <Timeline
      key={plant.id}
      label="Notes"
      entries={notes.map(toComment)}
      loading={!isLoaded}
      foldEntries={{ first: 1, last: 10 }}
      foldReplies={{ first: 1, last: 3 }}
    />
  )
}
```

A comment with an `elementId` can take the focus from a script, but is no stop for Tab. With the focus on it, the keyboard and a screen reader go on from there. That is right when the page opens too: the address names the comment, and a browser does the same with one that is already in the page. `Timeline` itself never moves the focus to a linked comment.

A user can fold the replies around a highlighted comment. They stay folded until the user opens them, another reply in them becomes highlighted, or the user follows a link to the comment again: `Timeline` sees plain clicks on links in the whole page, and opens the replies if the link has the same address, query included, as the `href` or as the `elementId` in this page. The browser then scrolls to the element with the `elementId` and focuses it. If your router handles the click instead, the address stays the same, so the effect needs a value such as `visit` to run again. Do not change it for other reasons, as the effect takes the focus.

What is hidden is fixed when the list first shows; a list that had no entries in between folds anew. Entries that come later are always visible, and changing the numbers has no effect. Give the `Timeline` another `key` when it shows another subject, so that its lists fold anew. Hidden entries are not in the page, unlike those of `defaultFolded`.

**Board.** The items as cards in lanes, one for each option of a field. The user drags a card, or moves it with the menu on it, which reaches every place by keyboard and touch too:

```tsx
import { applyResourceView, Board, ResourceFilters, type ResourceView } from '@fx/ui'
import { useMemo, useState } from 'react'

interface PlantBoardProps {
  plants: Plant[]
  /** Saves the place, then loads the plants again. */
  savePlace: (id: number, lane: string, before?: number) => Promise<void>
}

function PlantBoard({ plants, savePlace }: PlantBoardProps) {
  const [view, setView] = useState<ResourceView>({})
  const shown = useMemo(() => applyResourceView(plants, fields, view), [plants, view])
  return (
    <>
      <ResourceFilters
        label="plants"
        items={plants}
        fields={fields}
        view={view}
        onViewChange={setView}
      />
      <Board
        label="plants"
        items={shown}
        fields={fields}
        laneField="status"
        cardFields={['bed', 'planted']}
        onMove={(plant, { lane, before }) => savePlace(plant.id, lane, before?.id)}
      />
    </>
  )
}
```

`before` is the card that the moved one now stands in front of, or `null` at the end of the lane. The cards of a lane keep the order of `items`, so save the place if it should last. A card moves at once: return the promise from `onMove`, and update `items` when it is saved. While any save is under way, the board shows the arrangement that the user made, and changes that others make to lanes or order wait. Only a lane that goes away does so at once: a card that was moved to it is not shown until the save ends, and the other cards go where the new `items` have them. When every move has settled, the next new `items` array counts, so keep the same array while nothing has changed. If the promise rejects, the card goes back and a screen reader hears it. Showing the reason is up to you, with `error` or a toast. `from` is the lane that the board showed the card in. Without `onMove`, the cards stay where they are. To fix single cards, let `canMove` return `false` for their items. Items whose value is empty or not an option get a lane of their own after the others, which takes no other cards.

Set `fixedOrder` if the lanes have an order of their own, for example because your server sorts them. Cards then move only to other lanes, by dragging and with the menu, and the whole lane is marked instead of a place in it. `before` is always `null`, and a moved card is the last one of its lane until there are new `items`.

If `items` has only a part of the cards, for example the first page of each lane, say so with `laneTotal`, and put a button for the rest below the cards with `laneFooter`:

```tsx
<Board
  label="plants"
  items={loaded}
  fields={fields}
  laneField="status"
  fixedOrder
  laneTotal={(lane) => totals[lane]}
  laneFooter={(lane) =>
    hasMore(lane) && (
      <Button
        variant="ghost"
        size="sm"
        aria-label={`Show more ${lane}`}
        onClick={() => loadMore(lane)}
      >
        Show more
      </Button>
    )
  }
  onMove={(plant, { lane }) => saveStatus(plant.id, lane)}
/>
```

The lane then counts "20 of 134", or "20+" if `laneTotal` returns `'more'` because you do not know the number. Both functions get the value of the lane, `''` for the items without a value. The total must belong to the same state as `items`, so change them together: the board itself counts the moves that are not saved yet. Without `fixedOrder`, `before: null` in such a lane means after the last card that is loaded. The lane of the items without a value also shows if its total says that it has some. The board knows any other value that is not an option only from a loaded card, so add it to `options` to keep its lane.

**ResourceTree.** Items in items, to any depth. A button in front of a title folds what is below it:

```tsx
<ResourceTree
  label="Garden"
  items={beds}
  itemChildren={(item) => item.plants}
  fields={fields}
  itemHref={(item) => `/garden/${item.id}`}
  defaultOpen={['north']}
/>
```

The first visible field is the title, and the others follow it in the row, unless they are empty. An item whose `itemChildren` are `undefined` or an empty list has no button. Each `id` is unique in the whole tree, also as text. To control what is open, use `open` and `onOpenChange`, which gets the ids of the open items, and the `item` that the user has just opened or closed. The tree is made of nested lists with ordinary buttons and links, so Tab reaches each of them. What is below a closed item is not in the page. Every level is indented, by smaller steps where there is little room, so that a deep tree fits on a phone.

To load children when their item opens, return an object from `itemChildren`: `items` once they are there, and `loading`, `error` and `onRetry`. The tree shows these states below the item, but loads nothing by itself:

```tsx
<ResourceTree
  label="Garden"
  items={beds}
  itemChildren={(item) =>
    item.kind === 'bed'
      ? { ...loads[item.id], onRetry: () => loadPlants(item) } // { items, loading, error }
      : undefined
  }
  fields={fields}
  onOpenChange={(_, { item, open }) => {
    if (open && !loads[item.id]) loadPlants(item)
  }}
/>
```

An object without `items` that neither loads nor failed counts as not loaded yet. `onOpenChange` reports only what the user does, so for items in `defaultOpen`, and those that you open yourself, start the loading yourself too.

**FormDialog.** A form in a dialog, from a list of fields. Their names, types and options give `onSubmit` its types:

```tsx
<FormDialog
  title="New plant"
  trigger={<Button>New plant</Button>}
  fields={[
    { name: 'name', label: 'Name', required: true },
    { name: 'height', label: 'Height (cm)', type: 'number', min: 0 },
    { name: 'light', label: 'Light', type: 'select', options: [{ value: 'low', label: 'Shade' }] },
  ]}
  defaultValues={{ light: 'low' }}
  onSubmit={async ({ name, height, light }) => {
    const taken = await addPlant(name, height, light)
    return taken ? { name: 'There is already a plant with this name' } : undefined
  }}
/>
```

| `type` | Value | Also takes |
|---|---|---|
| `text` (default), `email`, `url`, `password` | text | `minLength`, `maxLength`, `pattern` |
| `date` | text such as `2026-03-14` | `min`, `max` |
| `datetime` | text such as `2026-03-14T09:30`, a local time without a zone | `min`, `max`, `step` in seconds |
| `textarea` | text | `rows`, `minLength`, `maxLength` |
| `number` | a number, or `null` if it is empty | `min`, `max`, `step` |
| `select` | the value of an option, or `''`, which always means no value | `options` |
| `multiselect` | a list of option values | `options` |
| `checkbox` | `true` or `false`; `required` means that it must be checked | |
| `custom` | what you pass to `onValueChange` | `render` |

Every field can have a `description`, `required` and `disabled`, and all but `checkbox` and `custom` a `placeholder`. A disabled field is not checked and submits its default value. The dialog closes when `onSubmit` succeeds. It stays open if you return messages by field name, which appear at their fields, or if you throw an error, whose `message` appears above the buttons. So does a message for a field that is disabled or not in the form. While a promise is pending the dialog stays open and takes no second submission. A press outside does not close it; Escape and Cancel do, and drop the input. With `confirmDiscard` they ask first if a value has changed since the opening. Every opening starts from `defaultValues`. Without a `trigger`, control the dialog with `open` and `onOpenChange`.

The `render` of a `custom` field gets `id`, `value`, `onValueChange`, `disabled`, `required`, `invalid`, `aria-labelledby` and `aria-describedby` for your control. Put the `id` on the element that takes the focus. With several inputs, such as the two ends of a range, give each of them the `aria-describedby`, and the value of `invalid` as `aria-invalid`, because the half-typed one gets the focus. An empty text, an empty list, `null` and `undefined` count as no value for `required`. A native input in there with a half-typed value, such as a date without its year, stops the submission: the message of the browser appears at the field, `invalid` is `true` and the input gets the focus. This covers the inputs inside the element of the field, not those in a popup elsewhere in the page. An `Input` or another control of this library does the same for all of its limits, but only one such control in each `custom` field. The form does not check the other limits of a native input.

For `datetime`, a text with a zone, as from `toISOString()`, is not a value: the control stays empty. Convert it to local time first.

An `errorAction` is a button or a link that stands beside the error of its field. It gets the `message`, the current `value` in the type that the field submits, and `onValueChange`, which sets another one. It can open a dialog, such as another `FormDialog`:

```tsx
function NewPlant({ onSubmit }: { onSubmit: (plant: { bed: string }) => void }) {
  const [beds, setBeds] = useState<string[]>([])
  return (
    <FormDialog
      title="New plant"
      trigger={<Button>New plant</Button>}
      fields={[
        {
          name: 'bed',
          label: 'Bed',
          type: 'select',
          required: true,
          options: beds.map((bed) => ({ value: bed, label: bed })),
          errorAction: ({ onValueChange }) => (
            <FormDialog
              title="New bed"
              trigger={<Button size="xs">New bed</Button>}
              fields={[{ name: 'name', label: 'Name', required: true }]}
              onSubmit={({ name }) => {
                setBeds([...beds, name])
                onValueChange(name)
              }}
            />
          ),
        },
      ]}
      onSubmit={onSubmit}
    />
  )
}
```

`onValueChange` works for every type of field, also for an option that the action adds in the same step, as here. The error of the submission goes away, the field is checked again, and the focus moves to the control. If the new value is wrong too, there is a new error with its action. The value is for the field as it is after the action: nothing happens if the field is removed, renamed or disabled by then, and the value has to fit a type or options that have changed. Give a value that the field can hold, not an unknown option or a text for a number. As browsers do for every value that code sets, the field does not check `minLength` and `maxLength`. A `custom` field gets the value as from its own control, so what is half typed there stays.

The action goes away with its error, so at the first key typed. Put a button that should always be in reach into the `description` of the field. If it also has to set the value, use a `custom` field, whose `render` gets `onValueChange`.

Put inputs into a dialog that the action opens, not beside the error, where they would belong to the form of the field. A dialog that the action has opened stays open when the component around it renders again. It goes away together with the action when the field has no error any more, and the next error can start with a new action. So keep state that has to last, such as the beds here, in the component around the form dialog. A `Button` does not submit the form; a plain `<button>` needs `type="button"`. A screen reader reads only the message as the description of the control, so give the action a text that is clear without it.

When a failed submission moves the focus to a field, the dialog also shows the error of that field and its action. In a field that is taller than the dialog, they stay at the lower edge.

With `confirmDiscard`, Escape, Cancel and the close button in the corner open a question if there is something to lose. "Keep editing" goes back to the form as it was, and only "Discard" closes it and calls `onOpenChange(false)`. Give an object for other texts:

```tsx
<FormDialog
  title="New note"
  trigger={<Button>New note</Button>}
  fields={[{ name: 'text', label: 'Text', type: 'textarea' }]}
  confirmDiscard={{ title: 'Throw the note away?', confirmLabel: 'Throw away' }}
  onSubmit={({ text }) => addNote(text)}
/>
```

A half-typed date or number counts as a change, and going back to the first value does not. A value that an `errorAction` sets counts like one that the user enters. Disabled fields never count. The value of a `custom` field is compared with `Object.is`, a list item by item, and all values that count as none for `required` are the same. An object that you make anew for every change therefore always counts as changed. If you set `open` to `false` yourself, the dialog closes without the question.

**Loading and errors.** `ResourceList`, `DetailView`, `Timeline`, `Board` and `ResourceTree` take `loading`, `error`, `onRetry` and `empty`. Data that is already there stays visible during a reload and after a failed one. If loading fails and there are no items, a `ResourceList` keeps its column headers below the error, so that the user can still choose another sort. `EmptyState` stands in for content that is not there, with a `title`, a `description` and actions as its children. A `Board` shows its lanes instead of `empty` with `keepLanes`, or if `laneTotal` says that a lane has more.

If the items of a `ResourceList`, `Board` or `ResourceTree` can belong to an earlier view while the next ones load, such as after a change of the filters, set `outdated` too. If loading takes longer than a moment, the items are dimmed, and screen readers hear that they are earlier results, and that the results are current once `loading` and `outdated` are both `false` again, without an `error`. Change the two together:

```tsx
<ResourceList {...list} manual loading={isFetching} outdated={loadedView !== view} />
```

`LoadError` is the error alert of these patterns. Use it for a section of your own that loads by itself. It draws nothing if `error` is `undefined`, `null`, a boolean or an empty text; an empty list still draws the alert:

```tsx
<PageSection title="Weather">
  <LoadError error={error?.message} onRetry={reload} />
  {weather && <WeatherChart data={weather} />}
</PageSection>
```

The patterns take the focus when their "Try again" button goes away while it has it. With a `LoadError` of your own, move the focus yourself, for example to the content that has loaded.

**ResourceView.** Search, filters and sort order are one plain JSON object, for example to keep in the address:

```ts
{ search: 'fern', filters: { status: ['growing'], bed: [''] }, sort: { field: 'planted', direction: 'desc' } }
```

An item matches any of the values of a filter, and every filter. `''` stands for no value, and dates are ISO strings, as from `toISOString()`. The list keeps the view itself, from `defaultView` on, or you control it with `view` and `onViewChange`. With `manual`, the list shows the items as they are, because your server has already applied the view; give the fields with a filter `options` then, as the list does not know the other values. To use the same view on content of your own, combine `ResourceFilters`, the toolbar alone, with `applyResourceView(items, fields, view)`.

The second argument of `onViewChange`, a `ResourceViewChange`, says what the user did: its `type` is `search`, `filter`, `sort` or `clear`. A page can wait while the user types, and load at once after a click:

```tsx
import { type ResourceField, ResourceList, type ResourceView } from '@fx/ui'
import { useEffect, useRef } from 'react'

interface PlantListProps {
  plants: Plant[]
  /** With `options` for every filter: the list sees only the plants that the server sent. */
  fields: ResourceField<Plant>[]
  load: (view: ResourceView) => void
}

function PlantList({ plants, fields, load }: PlantListProps) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <ResourceList
      label="Plants"
      items={plants}
      fields={fields}
      manual
      onViewChange={(view, change) => {
        // Every change has the whole view, so the last one replaces a search that still waits.
        clearTimeout(timer.current)
        if (change.type === 'search') timer.current = setTimeout(() => load(view), 300)
        else load(view)
      }}
    />
  )
}
```

### Charts

The chart components have their own entry point and need [Recharts](https://recharts.github.io), an optional peer dependency. The main entry point never loads it.

```sh
bun add recharts
```

`ChartContainer` turns each colour in its `config` into a CSS variable, `--color-<key>`, and names the series in the tooltip and legend:

```tsx
import { Bar, BarChart, type ChartConfig, ChartContainer, ChartTooltip, XAxis } from '@fx/ui/charts'

const config: ChartConfig = { rain: { label: 'Rain (mm)', color: 'var(--chart-1)' } }
const data = [
  { month: 'Jan', rain: 40 },
  { month: 'Feb', rain: 65 },
]

export function RainChart() {
  return (
    <ChartContainer config={config}>
      <BarChart data={data}>
        <XAxis dataKey="month" />
        <ChartTooltip />
        <Bar dataKey="rain" fill="var(--color-rain)" />
      </BarChart>
    </ChartContainer>
  )
}
```

`@fx/ui/charts` also exports the common Recharts parts. Import any other part from `recharts`.

### Markdown

`Markdown` shows text that others wrote, in the style of `Prose`. It has its own entry point, because the parser is large:

```tsx
import { Markdown } from '@fx/ui/markdown'

<Markdown size="sm" compactHeadings>{note.text}</Markdown>
```

It knows CommonMark and GitHub's tables, task lists, strikethrough and bare links, and is made for untrusted text:

- HTML in the text is shown as text. Markdown between the tags still works.
- Links are written `[text](url)` or `<url>`. A bare address that starts with `https://`, `http://` or `www.`, and a bare email address, is a link too, without the punctuation after it. Quotation marks and Chinese and Japanese punctuation end an address, but letters straight after one belong to it, so put a space before them. Emphasis and entities in a bare address are read first, so put one like `<https://example.com/_a_>` in angle brackets.
- Links go to `http`, `https`, `mailto`, `tel` and relative addresses. A link to anything else is only its text.
- Images are links, because loading one tells its host about the reader. `images` shows those from `http`, `https` and relative addresses.
- Text that would take the parser too long is shown as it is. The slowest texts found below these limits took about two seconds in Node.js on a server; slower devices need longer:
  - 100,000 characters
  - 3,000 lines, where each quote or list that starts on a line counts as one more
  - 30,000 characters without a blank line between them, where each line break, tab, null character, backslash and `&` counts as ten more
  - 2,000 of the characters `* _ ~ [` without a blank line between them, where the `!` of an image counts too, and a backtick after a backslash counts as three. Text uses up a share of this limit and of the one above, which grows with the square of its size, and the shares of the whole text add up
  - 55 quotes and lists in each other, where two columns of indentation before one count as another
  - 100 levels of nesting of any kind, where a list has two
  - 100,000 characters added by references such as `[text][name]`, where each adds the address and the title of its definition, and an image without a text adds the address twice

`linkPatterns` makes links of other things that the text mentions. Each entry has a `pattern` and a function `href` that returns the address for a match:

```tsx
import { Markdown, type MarkdownLinkPattern } from '@fx/ui/markdown'

const linkPatterns: MarkdownLinkPattern[] = [
  { pattern: /\bBED-(\d+)\b/, href: ([, number]) => `/beds/${number}` },
  { pattern: /@([\p{L}\d]+)/u, href: ([, name = '']) => `/gardeners/${encodeURIComponent(name)}` },
]

<Markdown linkPatterns={linkPatterns}>{note.text}</Markdown>
```

- Nothing changes in code, links, bare addresses and the texts of images, or in text shown as it is because of the limits above. Where two matches overlap, the one of the earlier pattern counts.
- If `href` returns nothing, an empty text or an address that a link may not go to, the match stays text. So do empty matches, those of only spaces, and all further ones once the addresses for a text have more than 100,000 characters together.
- A pattern sees one piece of text at a time, so a match cannot go across emphasis, code or a link. `^` and `$` are the ends of such a piece, and the second argument of `href` tells what is beyond them.
- `href` runs while rendering, so it must not change anything. Encode what you put into an address with `encodeURIComponent`, as others wrote it.
- The limits above do not cover your patterns: an expression that is slow on some texts blocks the page.

The second argument of `href` has the one character directly `before` and `after` the match. It is `'\n'` for a line break, and `''` where the paragraph, heading or table cell starts or ends. This links `BED-12` only where it stands alone, and not in `*BED-12*` or `[north](/north)BED-12`:

```tsx
const linkPatterns: MarkdownLinkPattern[] = [
  {
    pattern: /\bBED-(\d+)\b/,
    href: ([, number], { before, after }) =>
      /^\s?$/.test(before) && /^[\s.,]?$/.test(after) ? `/beds/${number}` : null,
  },
]
```

Beside emphasis, code, a link or an image, the character is the mark in the Markdown source: the `*` of `*BED-12*`, the `)` of the link, or a backtick. The same character can also be a part of the text, as in `\*BED-12`. It is a mark only at the end of a piece: `before` where `match.index` is 0, and `after` where `match.index + match[0].length` is `match.input.length`.

Relative links reach `onNavigate` of the `Page` around them. If your page enforces Trusted Types, make your bundler use `index.js` of the package `decode-named-character-reference`, not its `index.dom.js`, which sets `innerHTML`.

### Status colours

`Badge` and `Alert` both have the variants `success`, `warning`, `info` and `destructive`:

```tsx
<Badge variant="warning">Dry</Badge>
<Alert variant="success">
  <AlertTitle>Watered</AlertTitle>
  <AlertDescription>The next time is on Friday.</AlertDescription>
</Alert>
```

The colours are pairs of tokens, such as `--warning` for the text and `--warning-surface` behind it. Not everyone sees the colour, so say the status in the text or with an icon that has a label.

### Tables

A `TableRow` with `aria-selected`, `aria-current` or `data-state="selected"` is drawn as selected. Use `aria-current` for the row of what the page shows, for example beside a detail view:

```tsx
<TableRow aria-current={plant.id === shown ? 'true' : undefined}>
```

### Collapsible

`CollapsibleTrigger` has a chevron that shows whether the content is open. If your trigger has an `<svg>` of its own, that takes the place of the chevron: turn it with `in-data-panel-open:rotate-180`. Set `indicator` to have the chevron beside an icon that is decoration, or `indicator={false}` to have none.

### Combobox

`ComboboxInput` is the whole control: a box with the input and the button that opens the list. Its `className` goes to the box, and its `ref` and other props to the input. With `multiple`, put `ComboboxChips` in it to show the chosen values. Each `ComboboxChip` has its own remove button.

```tsx
<Combobox items={['Apple', 'Banana', 'Cherry']} multiple>
  <ComboboxInput aria-label="Fruit" placeholder="Search fruit" className="w-80">
    <ComboboxChips>{(fruit) => <ComboboxChip key={String(fruit)}>{String(fruit)}</ComboboxChip>}</ComboboxChips>
  </ComboboxInput>
  <ComboboxContent>
    <ComboboxEmpty />
    <ComboboxList>
      {(fruit: string) => <ComboboxItem key={fruit} value={fruit}>{fruit}</ComboboxItem>}
    </ComboboxList>
  </ComboboxContent>
</Combobox>
```

With `variant="dropdown"`, `ComboboxInput` is a button that shows the value; put `ComboboxSearch` in the content to filter the list. `disabled` on `ComboboxInput` disables the input, its button and its chips, but not a popup that is kept open with `open`. `disabled` on `Combobox` also disables the popup, and leaves the value out when a form is submitted.

### Toasts

Render `<Toaster />` once, anywhere in the page, and call `toast()` from any code:

```tsx
import { Toaster, toast } from '@fx/ui'

<Toaster />

toast('Saved')
toast({
  title: 'Plant removed',
  description: 'Its notes are gone too.',
  action: { label: 'Undo', onClick: restorePlant },
})
```

`toast()` returns an id. Pass the same `id` again to replace a toast that is still open, and close one with `toast.close(id)` or all of them with `toast.close()`. A toast closes by itself after five seconds; set `timeout` on the toast or on the `Toaster` to change that, and use `0` to keep it open. `priority: 'high'` announces it at once. `limit` on the `Toaster` sets how many are visible, three by default.

### Confirmations and sheets

`ConfirmDialog` asks before an action. It is an `alertdialog`: a click outside does not close it. Control it with `open` and `onOpenChange`, and close it yourself in `onConfirm`, so that it can stay open with `pending` or `error`.

```tsx
<ConfirmDialog
  open={open}
  onOpenChange={setOpen}
  title="Remove this plant?"
  description="Its notes are removed too."
  confirmLabel="Remove"
  variant="destructive"
  onConfirm={removePlant}
/>
```

When the content is taller than the popup, it scrolls inside. The actions and the close button of a `ConfirmDialog` stay in place, and so does the close button of a `Sheet`.

### Toggle groups

The value of a `ToggleGroup` is always an array. One item can be pressed at a time, or several with `multiple`.

```tsx
<ToggleGroup aria-label="Alignment" value={value} onValueChange={setValue}>
  <ToggleGroupItem value="left">Left</ToggleGroupItem>
  <ToggleGroupItem value="right">Right</ToggleGroupItem>
</ToggleGroup>
```

### Date ranges

`DateRangeFields` is two native date inputs under one legend. The value is `{ from, to }`, with dates such as `2026-03-14` or `''` for none. It accepts any order, so check it yourself and pass a message as `error`.

```tsx
<DateRangeFields
  legend="Planted"
  value={range}
  onChange={setRange}
  error={range.from && range.to && range.from > range.to ? 'The end is before the start' : undefined}
/>
```

### Copy buttons

`CopyButton` and `TextBlock` copy their `text`, and `CommandBlock` its `commands`, to the clipboard. Pass `copy`, a function that takes the text, to copy in another way. The button shows a failure when the function throws or its promise rejects.

Use `CommandBlock` for commands, and `TextBlock` for other preformatted text, such as JSON or logs. `TextBlock` shows the text exactly as given, without syntax colours:

```tsx
<TextBlock label="Plant" text={JSON.stringify(plant, null, 2)} style={{ maxHeight: '20rem' }} />
```

Set a maximum height with `style` or a class, as above. Text that does not fit scrolls in both directions, also with the keyboard. The height includes the label: `6rem` is enough for a label of one line, and a longer label needs more. With room for the label and the button, both stay in view.

### Links in text

A plain `<a>` looks like the text around it. `TextLink` is a link for running text: in the same colour, but underlined. Links inside `Prose` and `Markdown` have their own style already.

```tsx
<p>
  The fern stands in the <TextLink href="/beds/north">North bed</TextLink>.
</p>
```

For the link of a router, pass it to `render`: `<TextLink render={<Link to="/beds/north" />}>North bed</TextLink>`.

## Comment threads

The comment-thread parts are presentational and compose like `Card`: they render whatever you pass in and do no data fetching or Markdown parsing. Rendering Markdown or HTML into React nodes is the consumer's job, so `comment.content` below is already-rendered React content, not an HTML string.

```tsx
import {
  Avatar, ClampedContent, Comment, CommentAuthor, CommentBody, CommentHeader, CommentMeta,
  type IdentityTone, identityIndex, Prose, Thread, ThreadExpander, ThreadItem, useCollapsedRange,
} from '@fx/ui'

function Comments({ comments }) {
  const { hiddenRange, hiddenCount, expand } = useCollapsedRange({ total: comments.length })
  return (
    <Thread aria-label="Comments">
      {comments.map((comment, index) => {
        if (hiddenRange && index >= hiddenRange[0] && index < hiddenRange[1]) {
          return index === hiddenRange[0] ? (
            <ThreadItem key="earlier">
              <ThreadExpander count={hiddenCount} onExpand={expand} />
            </ThreadItem>
          ) : null
        }
        const tone = identityIndex(comment.authorId) as IdentityTone
        return (
          <ThreadItem key={comment.id}>
            <Comment accent={tone}>
              <CommentHeader>
                <CommentAuthor
                  avatar={<Avatar label={comment.author} tone={tone} size="sm" decorative />}
                  name={comment.author}
                />
                <CommentMeta>· {comment.time}</CommentMeta>
              </CommentHeader>
              <CommentBody>
                <ClampedContent>
                  <Prose size="sm" compactHeadings>{comment.content}</Prose>
                </ClampedContent>
              </CommentBody>
            </Comment>
          </ThreadItem>
        )
      })}
    </Thread>
  )
}
```

### Identity colours

The theme defines eight accent tones, `--identity-1` to `--identity-8`, each with an `-foreground` pair, in light and dark; Tailwind sees them as `bg-identity-N`, `text-identity-N-foreground`, `border-identity-N` and so on. `identityIndex(key, count = 8)` hashes a stable key (FNV-1a) to a tone in `1..count`, so a person keeps the same colour everywhere.

### Avatar

A small avatar with initials (derived from `label` unless `initials` is given) or an `icon`. `tone` is `neutral`, `inverse` or an identity tone `1`–`8`; `size` is `sm` or `md`. It is a labelled `img`, or hidden from assistive technology with `decorative` when a visible name sits next to it.

### Prose

Typography wrapper for rich text. It styles the React children you pass and does not parse Markdown or render HTML strings. All its colours come from the text colour around it: muted text, borders and code backgrounds are fainter shades of it. So it follows light and dark mode without `prose-invert`, and stays readable on a card with its own colours if that card also sets its text colour. An element with its own theme, such as a nested `.dark` section, needs `bg-background text-foreground` for the same reason. `size` is `sm` (13px) or `base` (14px); `compactHeadings` keeps headings at body size so content never outweighs a surrounding header.

### ClampedContent

Clips content taller than `maxHeight` (default `20rem`) at a dashed line, with a Show more / Show less toggle. `fadeFrom` (default `var(--card)`) is the colour of the strip below the line, so set it to that of the surface behind the content. It only clamps when the content exceeds `maxHeight × threshold` (default `1.5`), expands when focus moves into the clipped region, and supports `expanded`/`defaultExpanded`/`onExpandedChange`. Measuring needs `ResizeObserver`; without it the content is shown in full.

### Comment

`Comment` is an `<article>` card with a 2px left stripe in its `accent` (`neutral`, `inverse` or `1`–`8`) and an optional `highlighted` ring. Compose it with `CommentHeader`, `CommentAuthor` (`avatar`, `name`, `meta`), `CommentMeta`, `CommentAction`, `CommentBody` and `CommentFooter`. A `CommentAction` placed directly in `CommentHeader` stays pinned top-right while the rest of the header wraps on narrow screens.

### Thread

`Thread` is an ordered list of `ThreadItem`s and needs an `aria-label` or `aria-labelledby`. `useCollapsedRange({ total, keepFirst = 1, keepLast = 5, minHidden = 3, forceVisible })` returns the `[start, end)` range to replace with a `ThreadExpander` ("Show N earlier comments"), or `null` when fewer than `minHidden` items would be hidden or a `forceVisible` index falls inside it. `expand()` reveals everything at once.

## Migrating to 3.0

Version 3.0 has a new look, and no way back to the old one: choose between [two themes](#themes). No export, prop, `data-slot` or token was removed. What follows can need a change in your code. Unless a point names one of them, it is for the npm package and the browser modules.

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

## Development

Use Bun to install repository dependencies and maintain the authoritative `bun.lock`. The packed-consumer verification uses npm to test installation of the published package.

```sh
bun install          # Install dependencies
bun run build        # Build library
bun run test         # Run tests
bun run lint         # Lint with Biome
bun run tokens       # Regenerate the token CSS and reference from src/tokens/tokens.ts
bun run utilities    # Regenerate the utility class reference from src/browser/utilities.ts
bun run llms         # Regenerate llms.txt from the source, this file and docs/cells.md
bun run storybook    # Start Storybook dev server
```

## License

[MIT](LICENSE)
