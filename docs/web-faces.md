# Write a tx web face

[tx](https://github.com/fx/tx) can show a plugin as a web page, called a *face*. This guide builds one with the patterns of this library: a list, a page for each item and a form. Then it adds a board, a chart, Markdown and links to single notes. There is nothing to build.

You need tx 3.5.0 or a later 3.x. The [plugin guide of tx](https://github.com/fx/tx/blob/main/docs/manual/plugins.md#web-faces) describes faces in full.

## Install

Add the marketplace of tx, whose plugin `web` serves the faces, and the one of this library:

```sh
tx marketplace add fx/tx
tx marketplace add fx/ui
```

## Write the face

Make a directory `my-garden` with these files:

```text
my-garden/
  .tx/config.json
  garden/plants.ts
  garden/list.tsx
  garden/detail.tsx
  garden/face.tsx
```

The manifest names the module of the face in `web`, and in `uses` the plugins whose components it imports. The plants are kept in the browser, which needs the capability `storage`.

`.tx/config.json`:

```json
{
  "tx": "^3.5.0",
  "plugins": [
    {
      "name": "garden",
      "description": "Plants and how they grow",
      "capabilities": { "storage": true },
      "uses": { "ui": "^3.0.0" },
      "web": { "module": "garden/face.tsx" }
    }
  ]
}
```

A face imports the components from `tx:ui`. The page around it brings React and the stylesheet.

One file holds the data: what a plant is, how the patterns show it, and where the plants are kept. A save writes the whole list, so of two saves at the same moment, for example from two tabs, one can be lost. That is fine for this example, but data that several people change belongs in a service. To use one, change `load` and `change` to call it with [`tx.fetch`](https://github.com/fx/tx/blob/main/docs/manual/plugins.md#requests-and-stored-values), and add its origin to `capabilities`, as in `"fetch": ["https://api.example.com"]`.

`garden/plants.ts`:

```ts
import type { ResourceField } from 'tx:ui'
import { useLive } from 'tx:web'

export interface Plant {
  id: string
  name: string
  status: 'seedling' | 'growing' | 'resting'
  height: number | null
  about: string
}

export const statuses = [
  { value: 'seedling', label: 'Seedling' },
  { value: 'growing', label: 'Growing' },
  { value: 'resting', label: 'Resting' },
] as const

export const fields: ResourceField<Plant>[] = [
  { id: 'name', label: 'Name' },
  { id: 'status', label: 'Status', filter: true, options: statuses },
  { id: 'height', label: 'Height (cm)', align: 'end', search: false },
]

const examples: Plant[] = [
  { id: '1', name: 'Fern', status: 'growing', height: 45, about: 'Keep it **moist**.' },
  { id: '2', name: 'Basil', status: 'seedling', height: 6, about: '' },
]

const load = async () => ((await tx.storage.read('plants')) ?? examples) as Plant[]

export function usePlants() {
  const { value, error, reload } = useLive({ load }, [])
  return {
    plants: value ?? [],
    change: async (update: (plants: Plant[]) => Plant[]) => {
      await tx.storage.write('plants', update(await load()))
      reload()
    },
    /** What the patterns show while there are no plants yet. */
    state: {
      loading: !value && !error,
      error: error ? String(error) : undefined,
      onRetry: reload,
    },
  }
}
```

The list has a search, a filter for the status and columns to sort by. The button opens a form.

`garden/list.tsx`:

```tsx
import { Button, FormDialog, Page, ResourceList } from 'tx:ui'
import { href } from 'tx:web'
import { fields, type Plant, statuses, usePlants } from './plants.ts'

function NewPlant({ onSave }: { onSave: (plant: Omit<Plant, 'id'>) => Promise<void> }) {
  return (
    <FormDialog
      title="New plant"
      trigger={<Button>New plant</Button>}
      fields={[
        { name: 'name', label: 'Name', required: true },
        { name: 'status', label: 'Status', type: 'select', required: true, options: statuses },
        { name: 'height', label: 'Height (cm)', type: 'number', min: 0 },
        { name: 'about', label: 'About', type: 'textarea' },
      ]}
      defaultValues={{ status: 'seedling' }}
      onSubmit={onSave}
    />
  )
}

export function Plants() {
  const { plants, change, state } = usePlants()
  return (
    <Page
      title="Plants"
      actions={
        <NewPlant
          onSave={(plant) => change((all) => [...all, { ...plant, id: String(Date.now()) }])}
        />
      }
    >
      <ResourceList
        label="plants"
        items={plants}
        fields={fields}
        itemHref={({ id }) => href(['plants', id])}
        {...state}
      />
    </Page>
  )
}
```

The page of a plant finds it by the `id` in the address.

`garden/detail.tsx`:

```tsx
import { DetailView, EmptyState, Page, PageSection } from 'tx:ui'
import { href, type Routed } from 'tx:web'
import { fields, usePlants } from './plants.ts'

export function PlantDetail({ params }: Routed) {
  const { plants, state } = usePlants()
  const plant = plants.find(({ id }) => id === params.id)
  return (
    <Page title={plant?.name ?? 'Plant'} breadcrumbs={[{ label: 'Plants', href: href([]) }]}>
      <DetailView
        item={plant}
        fields={fields.slice(1)}
        empty={<EmptyState title="There is no such plant" />}
        {...state}
      >
        <PageSection title="About">
          <p>{plant?.about || 'Nothing written yet.'}</p>
        </PageSection>
      </DetailView>
    </Page>
  )
}
```

The module of the face says which screen belongs to which address. tx follows the links between them, so `Page` needs no `onNavigate`. In a browser with the Navigation API, that takes no page load.

`garden/face.tsx`:

```tsx
import { pages } from 'tx:web'
import { PlantDetail } from './detail.tsx'
import { Plants } from './list.tsx'

export default pages({
  '': Plants,
  'plants/:id': PlantDetail,
})
```

## Run it

In the directory that holds `my-garden`:

```sh
tx marketplace add ./my-garden
tx web
```

tx asks you to approve what the manifest declares. Then open <http://127.0.0.1:7350/garden>. The address <http://127.0.0.1:7350/> opens the launcher of tx, which lists the faces. After an edit, load the page again.

The next four sections build on each other. In the edits, `-` marks a line to remove and `+` one to add.

## Add a board

The board shows the plants in one lane for each status. A card moves by dragging or with its menu.

`garden/board.tsx`:

```tsx
import { Board, Page } from 'tx:ui'
import { href } from 'tx:web'
import { navigation } from './navigation.ts'
import { fields, type Plant, usePlants } from './plants.ts'

export function PlantBoard() {
  const { plants, change, state } = usePlants()
  return (
    <Page title="Board" navigation={navigation('Board')}>
      <Board
        label="plants"
        items={plants}
        fields={fields}
        laneField="status"
        cardFields={['height']}
        itemHref={({ id }) => href(['plants', id])}
        onMove={(plant, { lane, before }) =>
          change((all) => {
            const others = all.filter(({ id }) => id !== plant.id)
            const index = before ? others.findIndex(({ id }) => id === before.id) : others.length
            return others.toSpliced(index, 0, { ...plant, status: lane as Plant['status'] })
          })
        }
        {...state}
      />
    </Page>
  )
}
```

Both screens show links to each other.

`garden/navigation.ts`:

```ts
import { href } from 'tx:web'

const links = [
  { label: 'Plants', href: href([]) },
  { label: 'Board', href: href(['board']) },
]

export const navigation = (current: string) =>
  links.map((link) => ({ ...link, current: link.label === current }))
```

`garden/list.tsx`:

```diff
 import { href } from 'tx:web'
+import { navigation } from './navigation.ts'
```

```diff
       title="Plants"
+      navigation={navigation('Plants')}
```

`garden/face.tsx`:

```diff
 import { pages } from 'tx:web'
+import { PlantBoard } from './board.tsx'
```

```diff
   '': Plants,
+  board: PlantBoard,
```

## Add a chart

The charts are a plugin of their own, `ui-charts`, because their code is large. Import it with `lazy`, so that only the screen with the chart loads it.

`garden/growth.tsx`:

```tsx
import { Bar, BarChart, type ChartConfig, ChartContainer, ChartTooltip, XAxis } from 'tx:ui-charts'
import { usePlants } from './plants.ts'

const config: ChartConfig = { height: { label: 'Height (cm)', color: 'var(--chart-1)' } }

export default function Growth() {
  const { plants } = usePlants()
  return (
    <ChartContainer config={config}>
      <BarChart data={plants}>
        <XAxis dataKey="name" />
        <ChartTooltip />
        <Bar dataKey="height" fill="var(--color-height)" />
      </BarChart>
    </ChartContainer>
  )
}
```

`garden/chart.tsx`:

```tsx
import { Page } from 'tx:ui'
import { lazy, Suspense } from 'react'
import { navigation } from './navigation.ts'

const Growth = lazy(() => import('./growth.tsx'))

export function PlantChart() {
  return (
    <Page title="Growth" navigation={navigation('Growth')}>
      <Suspense>
        <Growth />
      </Suspense>
    </Page>
  )
}
```

`garden/navigation.ts`:

```diff
   { label: 'Board', href: href(['board']) },
+  { label: 'Growth', href: href(['growth']) },
```

`garden/face.tsx`:

```diff
 import { PlantBoard } from './board.tsx'
+import { PlantChart } from './chart.tsx'
```

```diff
   board: PlantBoard,
+  growth: PlantChart,
```

`.tx/config.json`:

```diff
-      "uses": { "ui": "^3.0.0" },
+      "uses": { "ui": "^3.0.0", "ui-charts": "^3.0.0" },
```

A manifest that asks for more needs a new approval, and until then tx does not show the face:

```sh
tx marketplace approve my-garden
```

## Add Markdown

`Markdown` is in the plugin `ui-markdown`, because its parser is large too. The page of a plant loads it for the text about the plant.

`garden/detail.tsx`:

```diff
 import { href, type Routed } from 'tx:web'
+import { lazy, Suspense } from 'react'
 import { fields, usePlants } from './plants.ts'
+
+const Markdown = lazy(async () => ({ default: (await import('tx:ui-markdown')).Markdown }))
```

```diff
-          <p>{plant?.about || 'Nothing written yet.'}</p>
+          <Suspense>
+            <Markdown>{plant?.about || 'Nothing written yet.'}</Markdown>
+          </Suspense>
```

`.tx/config.json`:

```diff
-      "uses": { "ui": "^3.0.0", "ui-charts": "^3.0.0" },
+      "uses": { "ui": "^3.0.0", "ui-charts": "^3.0.0", "ui-markdown": "^3.0.0" },
```

Approve the change again:

```sh
tx marketplace approve my-garden
```

## Link to a part of a page

The part of an address after the `#` names an element of the page by its `id`. The page of a plant gets notes, and an address such as `/garden/plants/1#note-507` leads to one of them. The browser cannot scroll to a note that is not loaded yet, or give it the focus, so an effect does both.

`garden/notes.tsx`:

```tsx
import { PageSection, Timeline } from 'tx:ui'
import { useLive } from 'tx:web'
import { useEffect, useSyncExternalStore } from 'react'

const examples = [
  { id: 507, plant: '1', time: '2026-04-02T09:00:00Z', text: 'Moved it out of the sun.' },
  { id: 512, plant: '1', time: '2026-05-10T09:00:00Z', text: 'Three new fronds.' },
]

/** Stands for a request to a service. */
const load = async () => examples

const subscribe = (changed: () => void) => {
  addEventListener('hashchange', changed)
  return () => removeEventListener('hashchange', changed)
}

export function Notes({ plant }: { plant: string }) {
  const { value, error, reload } = useLive({ load }, [])
  const isLoaded = value !== undefined
  const target = useSyncExternalStore(subscribe, () => location.hash.slice(1))

  useEffect(() => {
    if (!isLoaded) return
    // After a change of page, tx scrolls to the top, which can be later than this effect
    const frame = requestAnimationFrame(() => {
      const note = document.getElementById(target)
      note?.scrollIntoView({ block: 'center' })
      note?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [target, isLoaded])

  return (
    <PageSection title="Notes">
      <Timeline
        label="Notes"
        entries={(value ?? [])
          .filter((note) => note.plant === plant)
          .map(({ id, time, text }) => ({
            kind: 'comment',
            id,
            time: new Date(time),
            body: text,
            elementId: `note-${id}`,
            href: `#note-${id}`,
            highlighted: target === `note-${id}`,
          }))}
        loading={!isLoaded && !error}
        error={error ? String(error) : undefined}
        onRetry={reload}
      />
    </PageSection>
  )
}
```

`garden/detail.tsx`:

```diff
 import { href, type Routed } from 'tx:web'
 import { lazy, Suspense } from 'react'
+import { Notes } from './notes.tsx'
```

```diff
-        <PageSection title="About">
-          <Suspense>
+        <Suspense>
+          <PageSection title="About">
             <Markdown>{plant?.about || 'Nothing written yet.'}</Markdown>
-          </Suspense>
-        </PageSection>
+          </PageSection>
+          {plant && <Notes plant={plant.id} />}
+        </Suspense>
```

The notes are in the same `Suspense` as the text above them. So they appear together with it, and a long text that arrives later cannot push them away after the scroll.

The time of a note is a link to the note itself. To link to one from another page, add the fragment to what `href` returns, which takes none itself: `` <a href={`${href(['plants', '1'])}#note-507`}>Moved</a> ``.

The focus lets the keyboard and a screen reader go on from the note. When a user follows the link to the same note again, the address does not change and the effect does not run. The browser itself then scrolls to the note and focuses it. If the note is a reply that the user has folded, `Timeline` opens the replies first.

`hashchange` reports links within the page. When a link leads to another page of the face, tx renders the screen again, and it reads the new address. The `id` of a note is unique among the notes of all plants. `location.hash` is percent-encoded, so use only the letters a to z, digits and hyphens in the `id` of an element, or decode it.

## Check the types

tx removes the types from a face without checking them. To check them, use the TypeScript compiler. `tx web types` prints the declarations of a face: those of `tx`, `tx:web` and React. With the name of a plugin, it prints the declarations of that plugin.

Save them in `my-garden`. In the directory that holds it:

```sh
mkdir -p my-garden/types
tx web types > my-garden/types/face.d.ts
tx web types ui > my-garden/types/ui.d.ts
tx web types ui-charts > my-garden/types/ui-charts.d.ts
tx web types ui-markdown > my-garden/types/ui-markdown.d.ts
```

Leave out the plugins that your manifest does not use, here and in `paths`, which says where the declarations of each plugin are.

`tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2024",
    "lib": ["ES2024", "DOM", "DOM.Iterable"],
    "jsx": "react-jsx",
    "types": [],
    "module": "Preserve",
    "moduleResolution": "Bundler",
    "moduleDetection": "force",
    "allowImportingTsExtensions": true,
    "noEmit": true,
    "strict": true,
    "paths": {
      "tx:ui": ["./types/ui.d.ts"],
      "tx:ui-charts": ["./types/ui-charts.d.ts"],
      "tx:ui-markdown": ["./types/ui-markdown.d.ts"]
    }
  },
  "include": ["**/*.ts", "**/*.tsx"]
}
```

Then run the compiler, for example with `npx` from Node.js. It writes no files, and prints nothing if it finds no error:

```sh
npx --package typescript tsc -p my-garden
```

The declarations are those of the installed versions. Print them again after an update of tx or of a plugin.

## Tips

**Markdown on most screens.** Then import it directly, with `import { Markdown } from 'tx:ui-markdown'`. Lazy loading only helps while some screens do without it.

**Copy buttons.** `CopyButton` needs no `copy` in a face, and no capability. With `copy={tx.clipboard.write}` the plugin needs the capability `clipboard`, and the button says that it copied even if the browser refused.

**State and the address.** When a link leads from one plant to another without a page load, only `id` changes, so React keeps the screen and all of its state, such as a half-written note. Give the part with the state a `key` from the address: `<NoteForm key={params.id} />`.

**A light face.** The page is dark, and tx sets fixed colours for its text and lines. For a light face, change `color-scheme` and those colours together, in a stylesheet of your own. `initial` brings back the colours of this library:

`garden/face.css`:

```css
:root {
  color-scheme: light;
  --tx-background: #fafafa;
  --tx-foreground: #202020;
  --tx-content: initial;
  --tx-muted: initial;
  --tx-chrome: initial;
  --tx-cursor: initial;
  --tx-positive: initial;
  --tx-caution: initial;
  --tx-danger: initial;
}
```

`.tx/config.json`:

```diff
-      "web": { "module": "garden/face.tsx" }
+      "web": { "module": "garden/face.tsx", "styles": ["garden/face.css"] }
```

More about colours is under [Colour scheme](browser-modules.md#colour-scheme).

**The other theme.** A face has the theme `webtui`. For `flat`, set the attribute at the top of the module of the face, before it draws anything: `document.documentElement.dataset.fxTheme = 'flat'`. It works in a light and in a dark face. See [Themes](browser-modules.md#themes).

**Versions.** `^3.0.0` takes 3.0.0 and any later 3.x release, but no pre-release. To try one, name it in the range, as in `^3.1.0-rc.1`, and install that version.

**Styling.** The page has no Tailwind CSS. For your own markup, use the [utility classes](utilities.md) that the stylesheet has, or add a stylesheet as above.

**Everything else.** [llms.txt](../llms.txt) describes every component. What it imports from `@fx/ui`, `@fx/ui/charts` and `@fx/ui/markdown` comes from `tx:ui`, `tx:ui-charts` and `tx:ui-markdown` in a face.
