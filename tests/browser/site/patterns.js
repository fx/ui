// Screens made of patterns. The address decides which one is open.
import {
  Button,
  EmptyState,
  Page,
  PageSection,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@fx/ui'
import { createElement as h, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'

const plants = [
  { id: 1, name: 'Fern', spot: 'Spot 2' },
  {
    id: 2,
    name: 'Climbing rose that has covered most of the wall behind the shed since last summer',
    spot: 'Spot 10',
  },
  { id: 3, name: 'Basil', spot: 'Spot 1' },
]

function PlantTable() {
  return h(
    Table,
    { 'aria-label': 'plants' },
    h(
      TableHeader,
      null,
      h(
        TableRow,
        null,
        h(TableHead, { scope: 'col' }, 'Name'),
        h(TableHead, { scope: 'col' }, 'Spot'),
      ),
    ),
    h(
      TableBody,
      null,
      plants.map(({ id, name, spot }) =>
        h(
          TableRow,
          { key: id },
          h(TableHead, { scope: 'row' }, h('a', { href: `?plant=${id}` }, name)),
          h(TableCell, null, spot),
        ),
      ),
    ),
  )
}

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
    h(PlantTable),
  )
}

function PlantScreen({ plant, ...props }) {
  return h(
    Page,
    { title: plant.name, breadcrumbs: [{ label: 'Plants', href: '?' }], ...props },
    h(PageSection, { title: 'Care' }, h('p', { className: 'text-sm' }, 'Water it twice a week.')),
    h(PageSection, { title: 'Notes' }, h(EmptyState, { title: 'No notes yet' })),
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
  const id = new URLSearchParams(address).get('plant')
  const plant = plants.find((candidate) => String(candidate.id) === id)
  const props = { ref: page, tabIndex: -1, onNavigate }
  return plant ? h(PlantScreen, { plant, ...props }) : h(ListScreen, props)
}

createRoot(document.getElementById('root')).render(h(Garden))
