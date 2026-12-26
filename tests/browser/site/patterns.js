// Screens made of patterns alone. The address decides which one is open.
import {
  applyResourceView,
  Badge,
  Board,
  Button,
  DetailView,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  EmptyState,
  FormDialog,
  Input,
  Page,
  PageSection,
  ResourceFilters,
  ResourceList,
  ResourceTree,
  Textarea,
  Timeline,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
} from '@fx/ui'
import { Markdown } from '@fx/ui/markdown'
import { createElement as h, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'

const statuses = [
  { value: 'seedling', label: 'Seedling' },
  { value: 'growing', label: 'Growing' },
  { value: 'resting', label: 'Resting' },
]

const tags = [
  { value: 'pot', label: 'In a pot' },
  { value: 'shade', label: 'Likes shade' },
  { value: 'winter', label: 'Winter hardy' },
]

const fernDescription = `
Keep it **moist**, but never wet. It grew from a cutting of the [climbing rose's](?plant=2) neighbour.

- [x] Move it into the shade
- [ ] Cut the brown leaves

| Month | Water | Light | Temperature | Fertilizer |
| --- | --: | --- | --- | --- |
| January | 100 ml | North window | 15 degrees | None |
| July | 400 ml | Behind the shed | 25 degrees | Every other week |
`

const firstPlants = [
  {
    id: 1,
    name: 'Fern',
    status: 'growing',
    height: 45,
    spot: 'Spot 2',
    tags: ['shade'],
    planted: '2026-03-14',
    description: fernDescription,
  },
  {
    id: 2,
    name: 'Climbing rose that has covered most of the wall behind the shed since last summer',
    status: 'resting',
    height: 210,
    spot: 'Spot 10',
    planted: '2024-10-03',
  },
  { id: 3, name: 'Basil', status: 'seedling', height: 6, planted: '2026-05-02' },
  { id: 4, name: 'Lavender', status: 'growing', height: 38, spot: 'Spot 1', planted: '2025-04-21' },
  { id: 5, name: 'Moss', status: 'growing', height: 2, spot: 'Spot 2', planted: '2025-11-09' },
]

const fields = [
  { id: 'name', label: 'Name' },
  {
    id: 'status',
    label: 'Status',
    filter: true,
    options: statuses,
    render: ({ status }) =>
      h(Badge, { variant: 'outline' }, statuses.find(({ value }) => value === status).label),
  },
  {
    id: 'spot',
    label: 'Spot',
    filter: true,
    options: Array.from({ length: 60 }, (_, index) => ({
      value: `Spot ${index + 1}`,
      label: `Spot ${index + 1}`,
    })),
  },
  { id: 'tags', label: 'Tags', options: tags },
  { id: 'height', label: 'Height (cm)', align: 'end' },
  { id: 'planted', label: 'Planted', value: ({ planted }) => new Date(`${planted}T12:00`) },
]

const formFields = [
  { name: 'name', label: 'Name', required: true, placeholder: 'Fern' },
  { name: 'status', label: 'Status', type: 'select', required: true, options: statuses },
  { name: 'spot', label: 'Spot', type: 'select', options: fields[2].options },
  { name: 'tags', label: 'Tags', type: 'multiselect', options: tags, placeholder: 'Add a tag' },
  { name: 'height', label: 'Height (cm)', type: 'number', min: 0, step: 'any' },
  { name: 'planted', label: 'Planted', type: 'date', required: true },
  {
    name: 'water',
    label: 'Water',
    type: 'custom',
    required: true,
    // A group cannot be marked as required, so its description says it.
    render: ({ id, value, onValueChange, disabled, invalid, ...control }) =>
      h(
        ToggleGroup,
        {
          variant: 'outline',
          value: value ? [value] : [],
          onValueChange: ([next]) => onValueChange(next),
          'aria-labelledby': control['aria-labelledby'],
          'aria-describedby': `${control['aria-describedby'] ?? ''} ${id}-required`,
          'aria-invalid': invalid,
          disabled,
        },
        h('span', { id: `${id}-required`, hidden: true }, 'Required'),
        ['Little', 'Much'].map((amount, index) =>
          h(ToggleGroupItem, { key: amount, value: amount, id: index ? undefined : id }, amount),
        ),
      ),
  },
  {
    name: 'edible',
    label: 'Edible',
    type: 'checkbox',
    description: 'Shown in the kitchen list',
  },
]

function PlantDialog({ plants, plant, onSave, ...props }) {
  return h(FormDialog, {
    fields: formFields,
    defaultValues: plant ?? { status: 'seedling', planted: '2026-06-01' },
    ...props,
    onSubmit: async (values) => {
      await new Promise((resolve) => setTimeout(resolve, 50))
      if (values.name === 'Cactus') throw new Error('Too dry for the garden')
      const taken = plants.some(({ id, name }) => id !== plant?.id && name === values.name)
      if (taken) return { name: `There is already a plant called ${values.name}` }
      onSave({ id: plants.length + 1, ...plant, ...values })
    },
  })
}

const views = [
  { label: 'List', href: '?' },
  { label: 'Board', href: '?board' },
  { label: 'Fern', href: '?plant=1' },
  { label: 'ClimbingRoseBehindTheShedThatCoversTheWall', href: '?plant=2' },
]

function ListScreen({ plants, onSave, ...props }) {
  return h(
    Page,
    {
      title: 'Plants',
      description: 'Everything that grows in the garden',
      navigation: views.map((view) => ({ ...view, current: view.href === '?' })),
      actions: h(PlantDialog, {
        plants,
        onSave,
        title: 'New plant',
        description: 'It joins the others at once.',
        submitLabel: 'Add plant',
        trigger: h(Button, null, 'New plant'),
      }),
      ...props,
    },
    h(ResourceList, {
      label: 'plants',
      items: plants,
      fields,
      itemHref: ({ id }) => `?plant=${id}`,
    }),
  )
}

function BoardScreen({ plants, onPlantsChange, sorted, partial, ...props }) {
  const [view, setView] = useState({})
  const [fails, setFails] = useState(false)
  const [sizes, setSizes] = useState({ seedling: 1, growing: 1, resting: 1 })
  const shown = useMemo(() => {
    const sort = sorted ? { field: 'name', direction: 'asc' } : undefined
    return applyResourceView(plants, fields, { ...view, sort })
  }, [plants, view, sorted])
  const inLane = (lane) => shown.filter(({ status }) => status === lane)
  const loaded = useMemo(
    () =>
      Object.entries(sizes).flatMap(([lane, size]) =>
        shown.filter(({ status }) => status === lane).slice(0, size),
      ),
    [shown, sizes],
  )
  return h(
    Page,
    {
      title: 'Plants',
      navigation: views.map((other) => ({ ...other, current: other.href === '?board' })),
      actions: h(
        Toggle,
        { variant: 'outline', pressed: fails, onPressedChange: setFails },
        'Lock the garden',
      ),
      width: 'full',
      ...props,
    },
    h(ResourceFilters, {
      label: 'plants',
      items: plants,
      fields,
      view,
      onViewChange: setView,
    }),
    h(Board, {
      label: 'plants',
      items: partial ? loaded : shown,
      fields,
      laneField: 'status',
      cardFields: ['spot', 'height'],
      itemHref: ({ id }) => `?plant=${id}`,
      // Sorted by name, and moss stays where it is.
      ...(sorted && { fixedOrder: true, canMove: ({ name }) => name !== 'Moss' }),
      // The first plant of each lane, and one more with each press.
      ...(partial && {
        laneTotal: (lane) => inLane(lane).length,
        laneFooter: (lane) =>
          inLane(lane).length > sizes[lane] &&
          h(
            Button,
            {
              variant: 'ghost',
              size: 'sm',
              onClick: () => setSizes({ ...sizes, [lane]: sizes[lane] + 1 }),
            },
            `Show more ${lane}`,
          ),
      }),
      onMove: async (plant, { lane, before }) => {
        await new Promise((resolve) => setTimeout(resolve, 200))
        if (fails) throw new Error('The garden is locked')
        onPlantsChange((all) => {
          const others = all.filter(({ id }) => id !== plant.id)
          const index = others.findIndex(({ id }) => id === before?.id)
          return others.toSpliced(index === -1 ? others.length : index, 0, {
            ...plant,
            status: lane,
          })
        })
      },
    }),
  )
}

const ada = { id: 'ada', name: 'Ada Lovelace' }
const grace = { id: 'hopper', name: 'Grace Hopper' }
const hoursAgo = (hours) => new Date(Date.now() - hours * 3_600_000)

const fernNotes = [
  { kind: 'event', id: 1, author: ada, time: new Date(2026, 2, 14, 12), text: 'planted it' },
  {
    kind: 'comment',
    id: 1,
    author: ada,
    time: hoursAgo(50),
    body: 'The lower leaves turn *yellow*.',
  },
  {
    kind: 'event',
    id: 2,
    author: grace,
    time: hoursAgo(28),
    text: `moved it next to the ${views[3].label}, away from the wind and the afternoon sun`,
  },
  {
    kind: 'comment',
    id: 2,
    author: grace,
    time: hoursAgo(3),
    body: `${views[3].label.repeat(3)}\n\n\`\`\`\n${'dry '.repeat(40)}\nwet\n\`\`\``,
  },
]

function PlantNotes({ first }) {
  const [notes, setNotes] = useState(first)
  const remove = (note) => setNotes((all) => all.filter((other) => other !== note))
  const add = (event) => {
    event.preventDefault()
    const body = new FormData(event.target).get('text')
    event.target.reset()
    setNotes((all) => [
      ...all,
      { kind: 'comment', id: Date.now(), author: ada, time: new Date(), body },
    ])
  }
  return h(
    Timeline,
    {
      label: 'Notes',
      entries: notes.map((note) =>
        note.kind === 'comment'
          ? {
              ...note,
              body: h(Markdown, { size: 'sm', compactHeadings: true }, note.body),
              actions:
                note.author === ada &&
                h(Button, { variant: 'ghost', size: 'xs', onClick: () => remove(note) }, 'Remove'),
            }
          : note,
      ),
      empty: h(EmptyState, { title: 'No notes yet' }),
    },
    h(
      'form',
      { className: 'flex flex-col items-end gap-2', onSubmit: add },
      h(Textarea, { name: 'text', 'aria-label': 'New note', required: true }),
      h(Button, { type: 'submit', size: 'sm' }, 'Add note'),
    ),
  )
}

function PlantScreen({ plants, plant, onSave, ...props }) {
  return h(
    Page,
    {
      title: plant.name,
      breadcrumbs: [{ label: 'Plants', href: '?' }],
      actions: h(PlantDialog, {
        plants,
        plant,
        onSave,
        title: 'Edit plant',
        trigger: h(Button, { variant: 'outline' }, 'Edit'),
      }),
      ...props,
    },
    h(
      DetailView,
      { item: plant, fields: fields.slice(1) },
      plant.description && h(Markdown, { size: 'sm' }, plant.description),
      h(
        PageSection,
        { title: 'Care' },
        h('p', { className: 'text-sm' }, `Needs ${(plant.water ?? 'little').toLowerCase()} water.`),
      ),
      h(PageSection, { title: 'Notes' }, h(PlantNotes, { first: plant.id === 1 ? fernNotes : [] })),
    ),
  )
}

// Writes down what caused the last change of the view.
function CausesScreen() {
  const [change, setChange] = useState()
  return h(
    Page,
    { title: 'Plants' },
    h(ResourceList, {
      label: 'plants',
      items: firstPlants,
      fields,
      onViewChange: (_, next) => setChange(next),
    }),
    h('pre', null, JSON.stringify(change)),
  )
}

const pots = Array.from({ length: 100 }, (_, index) => ({
  value: `${index + 1}`,
  label: `Pot ${index + 1}`,
}))

// The filters that are not a menu with check marks. The name of the rose is too long for a button.
function FiltersScreen({ defaultView }) {
  return h(
    Page,
    { title: 'Plants' },
    h(ResourceList, {
      label: 'plants',
      items: firstPlants,
      search: false,
      defaultView,
      fields: [
        { id: 'name', label: 'Name', filter: { single: true, search: true } },
        {
          id: 'pot',
          label: 'Pot',
          value: ({ id }) => id * 10,
          options: pots,
          filter: { search: true },
        },
        { id: 'status', label: 'Status', options: statuses, filter: { single: true } },
        { ...fields[2], filter: { single: true, search: true } },
      ],
    }),
  )
}

// The first new try fails too.
function BrokenScreen() {
  const [tries, setTries] = useState(0)
  return h(
    Page,
    { title: 'Plants' },
    h(ResourceList, {
      label: 'plants',
      items: firstPlants,
      fields,
      error: tries < 2 && `The garden is closed (${tries})`,
      onRetry: () => setTries(tries + 1),
    }),
  )
}

function LoadingScreen() {
  return h(
    Page,
    { title: 'Fern' },
    h(DetailView, { item: null, loading: true, fields: fields.slice(1) }, 'Water it twice a week.'),
    h(Timeline, { label: 'Notes', entries: [], loading: true }),
  )
}

// Each reply answers the one before. The last one is highlighted.
function RepliesScreen() {
  const reply = (level) => ({
    kind: 'comment',
    id: 1,
    author: level % 2 ? grace : ada,
    time: hoursAgo(9 - level),
    body: `Level ${level} ${'ClimbingRose'.repeat(5)}`,
    highlighted: level === 5,
    replies: level < 5 ? [reply(level + 1)] : [],
  })
  const details = h('p', null, `From ${'ClimbingRose'.repeat(5)} to the shade`)
  return h(
    Page,
    { title: 'Fern' },
    h(Timeline, {
      label: 'Notes',
      entries: [
        { kind: 'event', id: 1, author: ada, time: hoursAgo(9), text: 'moved it', details },
        reply(0),
      ],
    }),
  )
}

// Long lists with links to each comment. The notes arrive a moment later. Shows the clicked links.
function ThreadScreen() {
  const [target, setTarget] = useState(location.hash.slice(1))
  const [visited, setVisited] = useState([])
  const [isLoaded, setLoaded] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setLoaded(true), 50)
    return () => clearTimeout(timer)
  }, [])
  useEffect(() => {
    if (isLoaded) document.getElementById(target)?.scrollIntoView({ block: 'center' })
  }, [target, isLoaded])

  const note = (elementId, index, replies = []) => ({
    kind: 'comment',
    id: index,
    author: index % 2 ? grace : ada,
    time: hoursAgo(80 - index),
    elementId,
    href: `#${elementId}`,
    body: `Text of ${elementId} ${'ClimbingRose'.repeat(5)}`,
    highlighted: elementId === target,
    replies,
  })
  const list = (name, length, repliesOf = () => []) =>
    Array.from({ length }, (_, index) => {
      const elementId = `${name}-${index + 1}`
      return note(elementId, index, repliesOf(elementId, index))
    })
  const entries = list('note', 12, (name, index) =>
    index === 5 || index === 11
      ? list(name, 12, (reply, at) => (at === 6 ? list(reply, 9) : []))
      : [],
  )
  return h(
    Page,
    {
      title: 'Fern',
      onNavigate: (href, event) => {
        event.preventDefault()
        history.pushState(null, '', href)
        setTarget(href.slice(1))
        setVisited([...visited, href])
      },
    },
    h(Timeline, {
      label: 'Notes',
      entries: isLoaded ? entries : [],
      loading: !isLoaded,
      foldEntries: { first: 1, last: 2 },
      foldReplies: { first: 1, last: 2 },
    }),
    h('pre', null, visited.join(' ')),
  )
}

// Replies that start folded, at three depths, far below links to them. The page reports each click on
// a link to a router, or leaves it to the browser. Pressing "r" renders the page again.
function AnswersScreen({ router = false }) {
  const [target, setTarget] = useState(decodeURIComponent(location.hash.slice(1)))
  const [visit, setVisit] = useState(0)
  const [renders, setRenders] = useState(0)
  useEffect(() => {
    const changed = () => setTarget(decodeURIComponent(location.hash.slice(1)))
    addEventListener('hashchange', changed)
    return () => removeEventListener('hashchange', changed)
  }, [])
  // biome-ignore lint/correctness/useExhaustiveDependencies: a visit of the same note counts too
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const note = document.getElementById(target)
      note?.scrollIntoView({ block: 'center' })
      note?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [target, visit])

  const note = (elementId, replies = []) => ({
    kind: 'comment',
    id: elementId,
    author: ada,
    time: hoursAgo(9),
    elementId,
    href: `#${elementId}`,
    body: h('div', { style: { minHeight: 300 } }, `Text of ${elementId}`),
    highlighted: elementId === target,
    defaultFolded: true,
    replies,
  })
  const depths = ['rose-1', 'rose-1-1', 'rose-1-1-1']
  const answers = depths.reduceRight((replies, id) => [note(id, replies)], [])
  const onNavigate = (href, event) => {
    event.preventDefault()
    history.pushState(null, '', href)
    setTarget(decodeURIComponent(href.slice(1)))
    setVisit(visit + 1)
  }
  return h(
    Page,
    {
      title: 'Rose',
      description: [...depths, 'rose%2D1'].map((id) =>
        h('a', { key: id, href: `#${id}`, className: 'mr-4' }, `See ${id}`),
      ),
      onKeyDown: ({ key }) => key === 'r' && setRenders(renders + 1),
      ...(router && { onNavigate }),
    },
    h('pre', null, `Renders: ${renders}`),
    h(Timeline, {
      label: 'Notes',
      entries: [note('fern'), note('moss'), note('basil'), note('rose', answers), note('ivy')],
    }),
  )
}

// Loses its first plant with every press of "d".
function DwindlingScreen() {
  const [items, setItems] = useState(firstPlants.slice(0, 2))
  return h(
    Page,
    { title: 'Plants', onKeyDown: ({ key }) => key === 'd' && setItems(items.slice(1)) },
    h(ResourceList, {
      label: 'plants',
      items,
      fields,
      search: false,
      itemHref: ({ id }) => `?plant=${id}`,
    }),
  )
}

// A new sort drops the plants. Pressing "f" lets it fail, and "a" answers it.
function FailingScreen() {
  const [view, setView] = useState({})
  const [load, setLoad] = useState({ items: firstPlants })
  const answer = {
    f: { items: [], error: 'The garden is closed' },
    a: { items: applyResourceView(firstPlants, fields, view) },
  }
  return h(
    Page,
    { title: 'Plants', onKeyDown: ({ key }) => answer[key] && setLoad(answer[key]) },
    h(ResourceList, {
      label: 'plants',
      fields,
      manual: true,
      view,
      onViewChange: (next) => {
        setView(next)
        setLoad({ items: [], loading: true })
      },
      ...load,
    }),
  )
}

// A list, a board and a tree of the same plants. Pressing "a" answers what the view asks for.
function OutdatedScreen() {
  const [view, setView] = useState({})
  const [answered, setAnswered] = useState(view)
  const shared = {
    label: 'plants',
    items: applyResourceView(firstPlants, fields, answered),
    fields,
    itemHref: ({ id }) => `?plant=${id}`,
    loading: view !== answered,
    outdated: view !== answered,
  }
  return h(
    Page,
    { title: 'Plants', onKeyDown: ({ key }) => key === 'a' && setAnswered(view) },
    h(ResourceList, { ...shared, manual: true, view, onViewChange: setView }),
    h(Board, { ...shared, laneField: 'status' }),
    h(ResourceTree, { ...shared, itemChildren: () => undefined }),
  )
}

// The form is part of the list, which starts empty.
function ToolbarScreen() {
  const [items, setItems] = useState([])
  return h(
    Page,
    { title: 'Plants' },
    h(ResourceList, {
      label: 'plants',
      items,
      fields,
      toolbar: h(FormDialog, {
        title: 'New plant',
        fields: formFields.slice(0, 1),
        trigger: h(Button, { size: 'sm' }, 'New plant'),
        onSubmit: ({ name }) =>
          setItems([{ ...firstPlants[0], id: items.length + 1, name }, ...items]),
      }),
    }),
  )
}

// Dates and times in every kind of field. Shows what it submits.
function TimesScreen() {
  const [submitted, setSubmitted] = useState()
  return h(
    Page,
    { title: 'Diary' },
    h(FormDialog, {
      title: 'New entry',
      trigger: h(Button, null, 'New entry'),
      fields: [
        { name: 'planted', label: 'Planted', type: 'date' },
        { name: 'watered', label: 'Watered', type: 'datetime', min: '2020-01-01T00:00' },
        {
          name: 'potted',
          label: 'Potted',
          type: 'custom',
          render: ({ value, onValueChange, required: _, invalid, ...control }) =>
            h('input', {
              type: 'datetime-local',
              ...control,
              value: value ?? '',
              onChange: (event) => onValueChange(event.target.value),
              'aria-invalid': invalid,
            }),
        },
        {
          name: 'cut',
          label: 'Cut',
          type: 'custom',
          render: ({ value, onValueChange, required: _, invalid, ...control }) =>
            h(Input, {
              type: 'datetime-local',
              ...control,
              value: value ?? '',
              onValueChange: (next) => onValueChange(next),
              'aria-invalid': invalid,
              min: '2020-01-01T00:00',
            }),
        },
      ],
      onSubmit: setSubmitted,
    }),
    submitted && h('output', null, JSON.stringify(submitted)),
  )
}

// Fields that can be half typed, with actions that set no value or a real one.
function HalvesScreen() {
  const [submitted, setSubmitted] = useState()
  const half = (name, label, type, next) => ({
    name,
    label,
    type,
    errorAction: ({ onValueChange }) =>
      [null, next].map((choice) =>
        h(
          Button,
          { key: choice, variant: 'outline', size: 'xs', onClick: () => onValueChange(choice) },
          `${label}: ${choice ?? 'none'}`,
        ),
      ),
  })
  return h(
    Page,
    { title: 'Sizes' },
    h(FormDialog, {
      title: 'New size',
      trigger: h(Button, null, 'New size'),
      fields: [
        half('height', 'Height', 'number', 200),
        half('planted', 'Planted', 'date', '2026-03-14'),
        half('watered', 'Watered', 'datetime', '2026-03-14T09:30'),
      ],
      onSubmit: setSubmitted,
    }),
    submitted && h('output', null, JSON.stringify(submitted)),
  )
}

// A dialog with a plain form.
function BedDialog({ place, onAdd }) {
  const [open, setOpen] = useState(false)
  const title = `New bed: ${place}`
  return h(
    Dialog,
    { open, onOpenChange: setOpen },
    h(DialogTrigger, { render: h(Button, { variant: 'outline', size: 'xs' }, title) }),
    h(
      DialogContent,
      null,
      h(DialogTitle, null, title),
      h(
        'form',
        {
          onSubmit: (event) => {
            event.preventDefault()
            onAdd(new FormData(event.currentTarget).get('bed'))
            setOpen(false)
          },
        },
        h('input', { name: 'bed', 'aria-label': 'Name' }),
        h(Button, { type: 'submit' }, 'Add'),
      ),
    ),
  )
}

// A form dialog that opens other forms from several places.
function FormsScreen() {
  const [submitted, setSubmitted] = useState([])
  const setPot = useRef()
  return h(
    Page,
    { title: 'Beds' },
    h(
      FormDialog,
      {
        title: 'New plant',
        trigger: h(Button, null, 'New plant'),
        fields: [
          {
            name: 'bed',
            label: 'Bed',
            required: true,
            description: h(BedDialog, {
              place: 'description',
              onAdd: (bed) => setPot.current(bed),
            }),
            errorAction: () =>
              h(BedDialog, { place: 'action', onAdd: (bed) => setPot.current(bed) }),
          },
          {
            name: 'pot',
            label: 'Pot',
            type: 'custom',
            render: ({ id, value, onValueChange }) => {
              setPot.current = onValueChange
              return h(
                'div',
                null,
                h('input', { id, 'aria-label': 'Pot', readOnly: true, value: value ?? '' }),
                h(BedDialog, { place: 'custom field', onAdd: onValueChange }),
              )
            },
          },
        ],
        onSubmit: (values) => setSubmitted((all) => [...all, values]),
      },
      h(BedDialog, { place: 'children', onAdd: (bed) => setPot.current(bed) }),
    ),
    h('output', null, JSON.stringify(submitted)),
  )
}

// A select without options. The action beside its error adds one, and can also choose it.
function MissingScreen({ choose = false }) {
  const [submitted, setSubmitted] = useState()
  const [beds, setBeds] = useState([])
  const [watered, setWatered] = useState(1)
  useEffect(() => {
    const water = () => setWatered((count) => count + 1)
    addEventListener('water', water)
    return () => removeEventListener('water', water)
  }, [])
  return h(
    Page,
    { title: 'Beds' },
    h(FormDialog, {
      title: 'New plant',
      trigger: h(Button, null, 'New plant'),
      fields: [
        {
          name: 'bed',
          label: 'Bed',
          type: 'select',
          required: true,
          options: beds.map((bed) => ({ value: bed, label: bed })),
          errorAction: ({ onValueChange }) =>
            h(FormDialog, {
              title: 'New bed',
              submitLabel: 'Add',
              trigger: h(Button, { variant: 'outline', size: 'xs' }, 'New bed'),
              fields: [{ name: 'bed', label: 'Name', required: true }],
              onSubmit: ({ bed }) => {
                setBeds([...beds, bed])
                if (choose) onValueChange(bed)
              },
            }),
        },
      ],
      onSubmit: setSubmitted,
    }),
    h('output', null, submitted ? JSON.stringify(submitted) : watered),
  )
}

// A long form whose first submission is refused at every field. Each error has an action.
function FixesScreen() {
  const [submitted, setSubmitted] = useState()
  const refused = useRef(false)
  const fix = (label, next) => ({
    errorAction: ({ onValueChange }) =>
      h(Button, { variant: 'outline', size: 'xs', onClick: () => onValueChange(next) }, label),
  })
  const fields = [
    { name: 'name', label: 'Name', required: true, ...fix('Call it Fern', 'Fern') },
    {
      name: 'bed',
      label: 'Bed',
      type: 'custom',
      required: true,
      ...fix('Take bed 3', 3),
      render: ({ id, value, onValueChange, 'aria-describedby': describedBy }) =>
        h(
          Toggle,
          {
            id,
            'aria-describedby': describedBy,
            pressed: value === 3,
            onPressedChange: () => onValueChange(1),
          },
          'Bed 3',
        ),
    },
    { name: 'height', label: 'Height', type: 'number', ...fix('Leave out the height', null) },
    { name: 'planted', label: 'Planted', type: 'date', ...fix('Planted in March', '2026-03-14') },
    {
      name: 'watered',
      label: 'Watered',
      type: 'datetime',
      ...fix('Watered in March', '2026-03-14T09:30'),
    },
    { name: 'notes', label: 'Notes', type: 'textarea', ...fix('Say it is new', 'New') },
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      options: statuses,
      ...fix('Growing now', 'growing'),
    },
    {
      name: 'tags',
      label: 'Tags',
      type: 'multiselect',
      options: tags,
      ...fix('Put it in a pot', ['pot']),
    },
    { name: 'edible', label: 'Edible', type: 'checkbox', ...fix('It is edible', true) },
    {
      name: 'gardener',
      label: 'Gardener',
      errorAction: ({ onValueChange }) =>
        h(FormDialog, {
          title: 'New gardener',
          submitLabel: 'Add',
          trigger: h(Button, { variant: 'outline', size: 'xs' }, 'New gardener'),
          fields: [{ name: 'first', label: 'First name', required: true }],
          onSubmit: ({ first }) => onValueChange(first),
        }),
    },
  ]
  return h(
    Page,
    { title: 'Beds' },
    h(FormDialog, {
      title: 'New plant',
      trigger: h(Button, null, 'New plant'),
      fields,
      defaultValues: { height: 300 },
      onSubmit: async (values) => {
        if (!refused.current) {
          refused.current = true
          return Object.fromEntries(
            fields.map(({ name }) => [name, `The garden cannot take this ${name} at the moment`]),
          )
        }
        setSubmitted(values)
        return undefined
      },
    }),
    submitted && h('output', null, JSON.stringify(submitted)),
  )
}

// A tall field, whose bed is refused.
function RefusedScreen({ errorAction, more = '' }) {
  return h(
    Page,
    { title: 'Beds' },
    h(FormDialog, {
      title: 'New plant',
      trigger: h(Button, null, 'New plant'),
      fields: [
        { name: 'name', label: 'Name', required: true, errorAction },
        {
          name: 'bed',
          label: 'Bed',
          type: 'custom',
          required: true,
          errorAction,
          render: ({ id, value, onValueChange, disabled: _, required: __, invalid, ...control }) =>
            h(
              'div',
              { role: 'group', ...control, 'aria-invalid': invalid, className: 'grid gap-4' },
              Array.from({ length: 14 }, (___, index) =>
                h(
                  Toggle,
                  {
                    key: index,
                    ...(index === 0 && { id }),
                    pressed: value === index + 1,
                    onPressedChange: () => onValueChange(index + 1),
                  },
                  `Bed ${index + 1}`,
                ),
              ),
            ),
        },
      ],
      onSubmit: async () => ({
        bed: `The bed is full. Take another one, or move a plant to a bed with more room.${more}`,
      }),
    }),
  )
}

// Asks before it drops what was typed, and counts how often it has closed.
function DiscardScreen() {
  const [open, setOpen] = useState(false)
  const [closed, setClosed] = useState(0)
  return h(
    Page,
    { title: 'Notes' },
    h(
      FormDialog,
      {
        title: 'New note',
        trigger: h(Button, null, 'New note'),
        confirmDiscard: true,
        open,
        onOpenChange: (next) => {
          setOpen(next)
          if (!next) setClosed(closed + 1)
        },
        fields: [
          { name: 'text', label: 'Text', type: 'textarea', rows: 12 },
          { name: 'planted', label: 'Planted', type: 'date' },
          { name: 'height', label: 'Height', type: 'number' },
          { name: 'status', label: 'Status', type: 'select', options: statuses },
          { name: 'tags', label: 'Tags', type: 'multiselect', options: tags },
        ],
        onSubmit: () => {},
      },
      h(FormDialog, {
        title: 'New gardener',
        trigger: h(Button, { variant: 'outline' }, 'New gardener'),
        confirmDiscard: true,
        fields: [{ name: 'name', label: 'Name' }],
        onSubmit: () => {},
      }),
    ),
    h('output', null, closed),
  )
}

// The shed and the compost load when they open. Pressing "l" ends the loading: the first time with
// an error. Pressing "c" closes everything. With `short`, there is only the
// first item, and the tree is as wide as its short titles.
function TreeScreen({ short = false }) {
  const long = short ? '' : 'ClimbingRose'.repeat(5)
  const level = (id) => ({
    id,
    name: `Level ${id} ${long}`,
    note: long,
    places: id < 10 ? [level(id + 1)] : [],
  })
  const [open, setOpen] = useState([])
  const [loads, setLoads] = useState({})
  const [failed, setFailed] = useState(false)
  const load = (id) => setLoads((all) => ({ ...all, [id]: { loading: true } }))
  const finish = () => {
    const found = { shed: [{ id: 'fern', name: 'Fern' }], compost: [] }
    const end = (id) =>
      failed ? { items: found[id] } : { error: 'The door is stuck', onRetry: () => load(id) }
    setFailed(true)
    setLoads((all) =>
      Object.fromEntries(
        Object.entries(all).map(([id, state]) => [id, state.loading ? end(id) : state]),
      ),
    )
  }
  return h(
    Page,
    {
      title: 'Garden',
      onKeyDown: ({ key }) => {
        if (key === 'l') finish()
        if (key === 'c') setOpen([])
      },
    },
    h(ResourceTree, {
      ...(short && { style: { alignSelf: 'flex-start', width: 'fit-content' } }),
      label: 'Garden',
      items: [
        { id: 'north', name: 'North', light: 'Shade', places: [level(1)] },
        { id: 'shed', name: 'Shed', places: loads.shed ?? {} },
        { id: 'compost', name: 'Compost', places: loads.compost ?? {} },
        { id: 'barrel', name: 'Rain barrel', light: 'Half sun', note: 'Full' },
      ].slice(0, short ? 1 : 4),
      itemChildren: ({ places }) => places,
      fields: [
        { id: 'name', label: 'Name' },
        { id: 'light', label: 'Light', render: ({ light }) => light && h(Badge, null, light) },
        { id: 'note', label: 'Note' },
      ],
      itemHref: ({ id }) => `?place=${id}`,
      open,
      onOpenChange: (next, { item, open }) => {
        setOpen(next)
        if (open && ['shed', 'compost'].includes(item.id) && !loads[item.id]) load(item.id)
      },
    }),
  )
}

const areas = ['Garden', 'Tools', 'Harvest']
const manyAreas = [
  ...areas,
  ...['Compost', 'Greenhouse', 'Orchard', 'Seed exchange', 'Weather', 'ClimbingRose'.repeat(5)],
]

// A page with every kind of link. Choosing an area changes all the rest and leaves the focus alone.
function AreasScreen({ width, labels = areas }) {
  const [area, setArea] = useState('Garden')
  const link = (label) => ({ label, href: `?area=${label}` })
  return h(
    Page,
    {
      title: area,
      width,
      areas: labels.map((label) => ({ ...link(label), current: label === area })),
      breadcrumbs: area === 'Garden' ? [link('Allotment')] : [],
      navigation: ['Plants', 'Beds'].map((label) => ({
        ...link(label),
        current: label === 'Beds',
      })),
      onNavigate: (href, event) => {
        event.preventDefault()
        setArea(new URLSearchParams(href).get('area'))
      },
    },
    h(PageSection, { key: area, title: `All of ${area}` }),
  )
}

function Garden() {
  const [address, setAddress] = useState(location.search)
  const [plants, setPlants] = useState(firstPlants)
  const onSave = (saved) =>
    setPlants((all) =>
      all.some(({ id }) => id === saved.id)
        ? all.map((plant) => (plant.id === saved.id ? saved : plant))
        : [...all, saved],
    )
  const page = useRef(null)
  const shown = useRef(address)
  // The link that had the focus is gone with its screen.
  useEffect(() => {
    if (shown.current === address) return
    shown.current = address
    page.current.focus()
  }, [address])
  const onNavigate = (href, event) => {
    event.preventDefault()
    setAddress(href)
  }
  if (address === '?areas') return h(AreasScreen)
  if (address === '?areas=narrow') return h(AreasScreen, { width: 'narrow' })
  if (address === '?areas=full') return h(AreasScreen, { width: 'full' })
  if (address === '?areas=many') return h(AreasScreen, { labels: manyAreas })
  if (address === '?broken') return h(BrokenScreen)
  if (address === '?causes') return h(CausesScreen)
  if (address === '?filters') return h(FiltersScreen)
  if (address === '?filters=chosen')
    return h(FiltersScreen, { defaultView: { filters: { pot: ['50'], spot: ['Spot 50'] } } })
  if (address === '?toolbar') return h(ToolbarScreen)
  if (address === '?times') return h(TimesScreen)
  if (address === '?halves') return h(HalvesScreen)
  if (address === '?fixes') return h(FixesScreen)
  if (address === '?forms') return h(FormsScreen)
  if (address === '?missing') return h(MissingScreen)
  if (address === '?missing=chosen') return h(MissingScreen, { choose: true })
  if (address === '?refused') return h(RefusedScreen)
  if (address === '?discard') return h(DiscardScreen)
  if (address === '?refused=actions')
    return h(RefusedScreen, {
      more: ' The gardener knows which beds are free this week, and which plants stand well together.',
      errorAction: () => h(Button, { variant: 'outline', size: 'xs' }, 'Ask the gardener'),
    })
  if (address === '?loading') return h(LoadingScreen)
  if (address === '?replies') return h(RepliesScreen)
  if (address === '?thread') return h(ThreadScreen)
  if (address === '?answers') return h(AnswersScreen)
  if (address === '?answers=router') return h(AnswersScreen, { router: true })
  if (address === '?outdated') return h(OutdatedScreen)
  if (address === '?failing') return h(FailingScreen)
  if (address === '?dwindling') return h(DwindlingScreen)
  if (address === '?tree') return h(TreeScreen)
  if (address === '?tree=short') return h(TreeScreen, { short: true })
  const id = new URLSearchParams(address).get('plant')
  const plant = plants.find((candidate) => String(candidate.id) === id)
  const frame = { ref: page, tabIndex: -1, onNavigate }
  if (['?board', '?board=sorted', '?board=partial'].includes(address)) {
    const partial = address === '?board=partial'
    const sorted = partial || address === '?board=sorted'
    return h(BoardScreen, { plants, onPlantsChange: setPlants, sorted, partial, ...frame })
  }
  const shared = { plants, onSave, ...frame }
  return plant ? h(PlantScreen, { plant, ...shared }) : h(ListScreen, shared)
}

createRoot(document.getElementById('root')).render(h(Garden))
