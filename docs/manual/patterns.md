# Patterns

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

`author` is `{ id, name }` and can be left out; the `id` gives a colour that stays the same everywhere. An `id` is unique among the entries of its kind, also as text: not both `1` and `'1'`. Text wraps, and content that is wide by nature, such as a table, brings its own scrolling. [`Markdown`](components.md#markdown) does, so it fits as a `body`. Times of the last week read like "2d ago", older ones as a date. `highlighted` draws a ring around a comment, such as one that a link points to. The children stay below the entries in every state, so a form there keeps its text while the entries load, fail or change.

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
