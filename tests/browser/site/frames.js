// Titles in the frames of panels and windows.
import {
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  FormDialog,
  Input,
  Page,
  PageSection,
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
  Table,
  TableBody,
  TableCell,
  TableRow,
} from '@fx/ui'
import { createElement as h, useState } from 'react'
import { createRoot } from 'react-dom/client'

const long = 'Every plant that has to come into the greenhouse before the first frost of the year'

function TestCard({ title, name, action, children, header, ...props }) {
  return h(
    Card,
    { 'data-testid': name, ...props },
    h(
      CardHeader,
      header,
      h(CardTitle, null, title),
      action && h(CardAction, null, h(Button, { size: 'xs' }, action)),
    ),
    h(CardContent, null, children ?? 'Water it twice a week.'),
  )
}

function Changing() {
  const [title, setTitle] = useState('Fern')
  return h(
    'div',
    null,
    h(Button, { onClick: () => setTitle(long) }, 'Lengthen'),
    h(Button, { onClick: () => setTitle('Moss') }, 'Shorten'),
    h('div', { className: 'mt-4 max-w-sm' }, h(TestCard, { name: 'changing', title })),
  )
}

function Rows() {
  const [count, setCount] = useState(1)
  return [
    h(Button, { key: 'more', onClick: () => setCount(60) }, 'More rows'),
    h(Button, { key: 'fewer', onClick: () => setCount(1) }, 'Fewer rows'),
    ...Array.from({ length: count }, (_, index) => h('p', { key: index }, `Row ${index + 1}`)),
  ]
}

function Windows() {
  return h(
    'div',
    { className: 'flex flex-wrap gap-2' },
    h(
      Dialog,
      null,
      h(DialogTrigger, { render: h(Button) }, 'Rename'),
      h(
        DialogContent,
        null,
        h(
          DialogHeader,
          null,
          h(DialogTitle, null, 'Rename the fern'),
          h(DialogDescription, null, 'The old name stays in its notes.'),
        ),
        h(Input, { 'aria-label': 'Name', defaultValue: 'Fern' }),
        h(Rows),
      ),
    ),
    h(
      Sheet,
      null,
      h(SheetTrigger, { render: h(Button) }, 'Care'),
      h(SheetContent, { side: 'bottom' }, h(SheetTitle, null, 'Care'), h('p', null, 'Water it.')),
    ),
    h(FormDialog, {
      title: 'New plant',
      trigger: h(Button, null, 'New plant'),
      fields: [{ name: 'name', label: 'Name', required: true }],
      onSubmit: ({ name }) => ({ name: `There is already a plant called ${name}` }),
    }),
  )
}

function Garden() {
  return h(
    Page,
    {
      title: long,
      actions: h(Button, null, 'New task'),
      navigation: [
        { label: 'Plants', href: '#plants', current: true },
        { label: 'Beds', href: '#beds' },
      ],
    },
    h(Windows),
    h(Changing),
    h(PageSection, { title: 'Tasks', actions: h(Button, null, 'Add') }, 'Cut the roses.'),
    h(
      PageSection,
      { title: 'Plants before winter', actions: h(Button, null, 'Move all') },
      h(TestCard, { name: 'nested', title: 'Lemon tree' }),
      h(
        Table,
        null,
        h(TableBody, null, h(TableRow, { 'aria-selected': true }, h(TableCell, null, 'Olive'))),
      ),
      h(
        DropdownMenu,
        { modal: false },
        h(DropdownMenuTrigger, { render: h(Button) }, 'More'),
        h(DropdownMenuContent, null, h(DropdownMenuItem, null, 'Water')),
      ),
    ),
    h(TestCard, { name: 'short', title: 'Fern' }),
    h(TestCard, { name: 'action', title: 'A title for some of the width', action: 'Move' }),
    h('div', { className: 'bg-muted p-4' }, h(TestCard, { name: 'surface', title: 'Fern' })),
    h(TestCard, { name: 'padded', title: 'Fern', className: 'py-8' }),
    h(TestCard, { name: 'bare', title: 'Fern', className: 'py-0', header: { className: 'p-4' } }),
    h(TestCard, { name: 'tone', title: 'Fern', className: 'bg-muted' }),
    h('div', { dir: 'rtl' }, h(TestCard, { name: 'rtl', title: 'Fern' })),
    // The title cannot cover the line, or something cuts it off.
    h(TestCard, { name: 'clear', title: 'Fern', className: 'bg-transparent' }),
    h(TestCard, { name: 'cut', title: 'Fern', className: 'overflow-hidden' }),
    h('div', { className: 'overflow-auto' }, h(TestCard, { name: 'scrolled', title: 'Fern' })),
    h(TestCard, { name: 'borderless', title: 'Fern', className: 'border-0' }),
    h(
      Card,
      { 'data-testid': 'second' },
      h(CardContent, null, 'A picture'),
      h(CardHeader, null, h(CardTitle, null, 'Fern')),
      h(CardDescription, null, 'After the picture'),
    ),
  )
}

createRoot(document.getElementById('root')).render(h(Garden))
