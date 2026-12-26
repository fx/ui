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

function BoardScreen({ plants, onPlantsChange, ...props }) {
  const [view, setView] = useState({})
  const [fails, setFails] = useState(false)
  const shown = useMemo(() => applyResourceView(plants, fields, view), [plants, view])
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
      items: shown,
      fields,
      laneField: 'status',
      cardFields: ['spot', 'height'],
      itemHref: ({ id }) => `?plant=${id}`,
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

// Controls that can be half typed, with actions that set no value or a real one.
function HalvesScreen() {
  const [submitted, setSubmitted] = useState()
  const half = (name, label, type, next, Control) => ({
    name,
    label,
    type,
    ...(Control && { type: 'custom' }),
    render: ({ value, onValueChange, required: _, invalid, ...control }) =>
      h(Control, {
        type,
        ...control,
        value: value ?? '',
        onChange: (event) => onValueChange(event.target.value),
        'aria-invalid': invalid,
      }),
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
        half('height', 'Height', 'number', 200, 'input'),
        half('width', 'Width', 'number', 80, Input),
        half('planted', 'Planted', 'date', '2026-03-14', 'input'),
        half('potted', 'Potted', 'date', '2026-04-01', Input),
        half('watered', 'Watered', 'datetime', '2026-03-14T09:30'),
        half('cut', 'Cut', 'date', '2026-05-02'),
      ],
      onSubmit: setSubmitted,
    }),
    submitted && h('output', null, JSON.stringify(submitted)),
  )
}

// Fields with one more input in the description and in the action.
function AsidesScreen() {
  const [submitted, setSubmitted] = useState()
  const field = (name, label, render) => ({
    name,
    label,
    type: render ? 'custom' : 'number',
    render,
    required: true,
    description: h('input', { type: 'number', 'aria-label': `${label} in inches` }),
    errorAction: ({ onValueChange }) => [
      h('input', { key: 'feet', type: 'number', 'aria-label': `${label} in feet` }),
      h(Button, { key: 'none', onClick: () => onValueChange(null) }, `No ${name}`),
      h(Button, { key: 'some', onClick: () => onValueChange(20) }, `Usual ${name}`),
    ],
  })
  return h(
    Page,
    { title: 'Sizes' },
    h(FormDialog, {
      title: 'New size',
      trigger: h(Button, null, 'New size'),
      fields: [
        field('height', 'Height'),
        field('depth', 'Depth', ({ id, value, onValueChange, ...control }) =>
          h('input', {
            id,
            type: 'number',
            'aria-labelledby': control['aria-labelledby'],
            value: value ?? '',
            onChange: (event) => onValueChange(event.target.value),
          }),
        ),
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
            errorAction: ({ onValueChange }) =>
              h(BedDialog, { place: 'action', onAdd: onValueChange }),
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

// An action with an input that has the name of its field.
function Rename({ onRename }) {
  const [draft, setDraft] = useState('')
  return [
    h(Input, {
      key: 'input',
      name: 'name',
      'aria-label': 'Other name',
      required: true,
      value: draft,
      onValueChange: setDraft,
    }),
    h(Button, { key: 'button', onClick: () => onRename(draft) }, 'Rename'),
  ]
}

function RenameDialog({ onRename }) {
  return h(
    Dialog,
    null,
    h(DialogTrigger, { render: h(Button) }, 'Other name'),
    h(
      DialogContent,
      null,
      h(DialogTitle, null, 'Other name'),
      h(
        'form',
        {
          onSubmit: (event) => {
            event.preventDefault()
            onRename(new FormData(event.currentTarget).get('name'))
          },
        },
        h(Input, { name: 'name', 'aria-label': 'Other name', required: true }),
        h(Button, { type: 'submit' }, 'Rename'),
      ),
    ),
  )
}

// A form whose first submission is refused at the name.
function NamesScreen({ action }) {
  const [submitted, setSubmitted] = useState([])
  return h(
    Page,
    { title: 'Names' },
    h(FormDialog, {
      title: 'New plant',
      trigger: h(Button, null, 'New plant'),
      defaultValues: { name: 'Fern' },
      fields: [
        {
          name: 'name',
          label: 'Name',
          errorAction: ({ onValueChange }) => h(action, { onRename: onValueChange }),
        },
      ],
      onSubmit: (values) => {
        setSubmitted((all) => [...all, values])
        return submitted.length === 0 ? { name: 'Taken' } : undefined
      },
    }),
    h('output', null, JSON.stringify(submitted)),
  )
}

// A number that an action replaces by a text, and an action that closes the dialog.
function SwapScreen() {
  const [submitted, setSubmitted] = useState()
  const [open, setOpen] = useState(false)
  const [known, setKnown] = useState(true)
  return h(
    Page,
    { title: 'Sizes' },
    h(FormDialog, {
      title: 'New size',
      trigger: h(Button, null, 'New size'),
      open,
      onOpenChange: setOpen,
      defaultValues: { height: 300 },
      fields: [
        {
          name: 'height',
          label: 'Height',
          ...(known && { type: 'number', max: 200 }),
          errorAction: ({ onValueChange }) => {
            const action = (label, handle) =>
              h(
                Button,
                {
                  onClick: () => {
                    onValueChange(known ? 'Unknown' : '')
                    handle()
                  },
                },
                label,
              )
            return h(
              'div',
              null,
              action('Not known', () => setKnown(false)),
              action('Do it later', () => setOpen(false)),
            )
          },
        },
      ],
      onSubmit: setSubmitted,
    }),
    submitted && h('output', null, JSON.stringify(submitted)),
  )
}

// Actions that keep a value, and one that also changes the field.
function KeepScreen() {
  const [submitted, setSubmitted] = useState([])
  const [max, setMax] = useState(200)
  const keep = (label) => ({
    errorAction: ({ value, onValueChange }) =>
      h(Button, { onClick: () => onValueChange(value) }, label),
  })
  return h(
    Page,
    { title: 'Sizes' },
    h(FormDialog, {
      title: 'New size',
      trigger: h(Button, null, 'New size'),
      defaultValues: { name: 'Fern', status: 'growing', height: 300 },
      fields: [
        { name: 'name', label: 'Name', ...keep('Keep the name') },
        {
          name: 'status',
          label: 'Status',
          type: 'select',
          options: statuses,
          ...keep('Keep the status'),
        },
        {
          name: 'height',
          label: 'Height',
          type: 'number',
          max,
          errorAction: ({ value, onValueChange }) =>
            h(
              Button,
              {
                onClick: () => {
                  onValueChange(value)
                  setMax(value)
                },
              },
              'Allow this height',
            ),
        },
      ],
      onSubmit: (values) => {
        setSubmitted((all) => [...all, values])
        return submitted.length === 0 ? { name: 'Taken', status: 'Not now' } : undefined
      },
    }),
    h('output', null, JSON.stringify(submitted)),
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
function RefusedScreen() {
  return h(
    Page,
    { title: 'Beds' },
    h(FormDialog, {
      title: 'New plant',
      trigger: h(Button, null, 'New plant'),
      fields: [
        { name: 'name', label: 'Name', required: true },
        {
          name: 'bed',
          label: 'Bed',
          type: 'custom',
          required: true,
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
        bed: 'The bed is full. Take another one, or move a plant to a bed with more room.',
      }),
    }),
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
  if (address === '?broken') return h(BrokenScreen)
  if (address === '?toolbar') return h(ToolbarScreen)
  if (address === '?times') return h(TimesScreen)
  if (address === '?halves') return h(HalvesScreen)
  if (address === '?asides') return h(AsidesScreen)
  if (address === '?swap') return h(SwapScreen)
  if (address === '?keep') return h(KeepScreen)
  if (address === '?names') return h(NamesScreen, { action: Rename })
  if (address === '?names=dialog') return h(NamesScreen, { action: RenameDialog })
  if (address === '?forms') return h(FormsScreen)
  if (address === '?refused') return h(RefusedScreen)
  if (address === '?fixes') return h(FixesScreen)
  if (address === '?loading') return h(LoadingScreen)
  if (address === '?replies') return h(RepliesScreen)
  if (address === '?dwindling') return h(DwindlingScreen)
  const id = new URLSearchParams(address).get('plant')
  const plant = plants.find((candidate) => String(candidate.id) === id)
  const frame = { ref: page, tabIndex: -1, onNavigate }
  if (address === '?board') return h(BoardScreen, { plants, onPlantsChange: setPlants, ...frame })
  const shared = { plants, onSave, ...frame }
  return plant ? h(PlantScreen, { plant, ...shared }) : h(ListScreen, shared)
}

createRoot(document.getElementById('root')).render(h(Garden))
