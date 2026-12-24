// Screens made of patterns alone. The address decides which one is open.
import { Badge, Button, DetailView, EmptyState, Page, PageSection, ResourceList } from '@fx/ui'
import { createElement as h, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'

const statuses = [
  { value: 'seedling', label: 'Seedling' },
  { value: 'growing', label: 'Growing' },
  { value: 'resting', label: 'Resting' },
]

const plants = [
  { id: 1, name: 'Fern', status: 'growing', height: 45, spot: 'Spot 2', planted: '2026-03-14' },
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
  { id: 'height', label: 'Height (cm)', align: 'end' },
  { id: 'planted', label: 'Planted', value: ({ planted }) => new Date(`${planted}T12:00`) },
]

function ListScreen(props) {
  return h(
    Page,
    {
      title: 'Plants',
      description: 'Everything that grows in the garden',
      navigation: [
        { label: 'List', href: '?', current: true },
        { label: 'Fern', href: '?plant=1' },
        { label: 'ClimbingRoseBehindTheShedThatCoversTheWall', href: '?plant=2' },
      ],
      actions: h(Button, null, 'New plant'),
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

function PlantScreen({ plant, ...props }) {
  return h(
    Page,
    { title: plant.name, breadcrumbs: [{ label: 'Plants', href: '?' }], ...props },
    h(
      DetailView,
      { item: plant, fields: fields.slice(1) },
      h(PageSection, { title: 'Care' }, h('p', { className: 'text-sm' }, 'Water it twice a week.')),
      h(PageSection, { title: 'Notes' }, h(EmptyState, { title: 'No notes yet' })),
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
      items: plants,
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
  )
}

// Loses its first plant with every press of "d".
function DwindlingScreen() {
  const [items, setItems] = useState(plants.slice(0, 2))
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

function Garden() {
  const [address, setAddress] = useState(location.search)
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
  if (address === '?loading') return h(LoadingScreen)
  if (address === '?dwindling') return h(DwindlingScreen)
  const id = new URLSearchParams(address).get('plant')
  const plant = plants.find((candidate) => String(candidate.id) === id)
  const props = { ref: page, tabIndex: -1, onNavigate }
  return plant ? h(PlantScreen, { plant, ...props }) : h(ListScreen, props)
}

createRoot(document.getElementById('root')).render(h(Garden))
