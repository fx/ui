// Titles in the frames of panels and windows.
import {
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Table,
  TableBody,
  TableCell,
  TableRow,
  Toaster,
  toast,
} from '@fx/ui'
import { createElement as h, useState } from 'react'
import { createRoot } from 'react-dom/client'

const long = 'Every plant that has to come into the greenhouse before the first frost of the year'

function TestCard({ title, name, action, children, header, titleClass, ...props }) {
  return h(
    Card,
    { 'data-testid': name, ...props },
    h(
      CardHeader,
      header,
      h(CardTitle, { className: titleClass }, title),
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

/** Changes its side while it is open. */
function Moving() {
  const [side, setSide] = useState('right')
  return h(
    Sheet,
    null,
    h(SheetTrigger, { render: h(Button) }, 'Beds'),
    h(
      SheetContent,
      { side },
      h(SheetTitle, null, 'Beds'),
      ...['right', 'bottom'].map((next) =>
        h(Button, { key: next, onClick: () => setSide(next) }, next),
      ),
      h(Rows),
    ),
  )
}

/** Windows with text up to the close button, also while it is away. */
function Closable() {
  const [asking, setAsking] = useState(false)
  const [pending, setPending] = useState(false)
  return [
    h(
      Dialog,
      { key: 'dialog' },
      h(DialogTrigger, { render: h(Button) }, 'Long dialog'),
      h(
        DialogContent,
        null,
        h(DialogHeader, null, h(DialogTitle, null, long), h(DialogDescription, null, long)),
        h(Input, { 'aria-label': 'Name' }),
      ),
    ),
    ...Object.entries({
      'Described dialog': [h(DialogDescription, { key: 'text' }, 'A new name.')],
      'Untitled dialog': [],
      // Nothing before the field is visible.
      'Hidden title dialog': [
        h('input', { key: 'id', type: 'hidden', name: 'id' }),
        h('p', { key: 'attribute', hidden: true }, 'Later'),
        h('p', { key: 'class', className: 'hidden' }, 'Later'),
        h(DialogTitle, { key: 'title', className: 'sr-only' }, 'Name'),
      ],
    }).map(([name, start]) =>
      h(
        Dialog,
        { key: name },
        h(DialogTrigger, { render: h(Button) }, name),
        h(DialogContent, { 'aria-label': 'Name' }, ...start, h(Input, { 'aria-label': 'Name' })),
      ),
    ),
    h(
      Dialog,
      { key: 'short' },
      h(DialogTrigger, { render: h(Button) }, 'Short dialog'),
      h(
        DialogContent,
        null,
        h(DialogHeader, null, h(DialogTitle, null, 'Name')),
        h(Input, { 'aria-label': 'Name' }),
      ),
    ),
    ...['right', 'bottom'].map((side) =>
      h(
        Sheet,
        { key: side },
        h(SheetTrigger, { render: h(Button) }, `Long ${side} sheet`),
        h(SheetContent, { side }, h(SheetTitle, null, long), h('p', null, long)),
      ),
    ),
    h(
      Sheet,
      { key: 'sheet' },
      h(SheetTrigger, { render: h(Button) }, 'Short sheet'),
      h(SheetContent, { side: 'bottom' }, h(SheetTitle, null, 'Name'), h('p', null, long)),
    ),
    h(
      Dialog,
      { key: 'footer' },
      h(DialogTrigger, { render: h(Button) }, 'Footer dialog'),
      h(
        DialogContent,
        { showCloseButton: false },
        h(DialogHeader, null, h(DialogTitle, null, 'Name')),
        h(Input, { 'aria-label': 'Name' }),
        h(DialogFooter, { showCloseButton: true }),
      ),
    ),
    ...['right', 'bottom'].flatMap((side) =>
      [undefined, 'p-3'].map((className) =>
        h(
          Sheet,
          { key: `${side} ${className}` },
          h(SheetTrigger, { render: h(Button) }, `Flush ${side} ${className ? 'padded' : 'sheet'}`),
          h(
            SheetContent,
            { side, flush: true },
            h(SheetHeader, { className }, h(SheetTitle, null, 'Name')),
            h(Input, { 'aria-label': 'Name' }),
          ),
        ),
      ),
    ),
    h(
      Sheet,
      { key: 'flush title' },
      h(SheetTrigger, { render: h(Button) }, 'Flush title sheet'),
      h(
        SheetContent,
        { side: 'bottom', flush: true },
        h(SheetTitle, null, 'Name'),
        h(Input, { 'aria-label': 'Name' }),
      ),
    ),
    h(Button, { key: 'ask', onClick: () => setAsking(true) }, 'Long question'),
    h(ConfirmDialog, {
      key: 'confirmation',
      open: asking,
      onOpenChange: setAsking,
      onConfirm: () => setPending(true),
      showCloseButton: true,
      pending,
      title: long,
      description: long,
    }),
    h(FormDialog, {
      key: 'form',
      title: long,
      description: long,
      trigger: h(Button, null, 'Long form'),
      fields: [{ name: 'name', label: 'Name' }],
      onSubmit: () => new Promise(() => {}),
    }),
    h(
      Button,
      { key: 'toast', onClick: () => toast({ title: long, description: long, timeout: 0 }) },
      'Long toast',
    ),
    h(
      Button,
      { key: 'brief', onClick: () => toast({ title: 'Saved', timeout: 0 }) },
      'Short toast',
    ),
  ]
}

function Many() {
  const [count, setCount] = useState(0)
  return [
    ...[10, 200].map((next) =>
      h(Button, { key: next, onClick: () => setCount(next) }, `${next} cards`),
    ),
    h(
      'div',
      { key: 'cards', 'data-testid': 'many' },
      Array.from({ length: count }, (_, index) =>
        h(TestCard, { key: index, title: 'A title for some of the width', action: 'Move' }),
      ),
    ),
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
    h(Moving),
    h(Closable),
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
    h(TestCard, { name: 'dark', title: 'Fern', style: { colorScheme: 'dark' } }),
    h(
      TestCard,
      { name: 'first', title: 'First' },
      h(
        TestCard,
        { name: 'level-2', title: 'Second' },
        h(
          TestCard,
          { name: 'level-3', title: 'Third' },
          h(TestCard, { name: 'level-4', title: '4' }),
        ),
      ),
    ),
    // The title cannot cover the line, or something cuts it off.
    h(TestCard, { name: 'clear', title: 'Fern', className: 'bg-transparent' }),
    h(TestCard, { name: 'cut', title: 'Fern', className: 'overflow-hidden' }),
    h('div', { className: 'overflow-auto' }, h(TestCard, { name: 'scrolled', title: 'Fern' })),
    h(TestCard, { name: 'ellipsis', title: long.repeat(3), titleClass: 'truncate' }),
    h(TestCard, { name: 'clamped', title: long.repeat(3), titleClass: 'line-clamp-1' }),
    h(TestCard, { name: 'limited', title: long.repeat(3), titleClass: 'max-h-5' }),
    h(TestCard, { name: 'fill', title: 'Fern', header: { className: 'bg-muted' } }),
    h(
      'div',
      { 'data-testid': 'scroller', className: 'overflow-auto', style: { height: 160 } },
      h('p', { style: { height: 160 } }, 'Above'),
      h(TestCard, { name: 'below', title: 'Fern' }),
      h('p', { style: { height: 320 } }, 'Below'),
    ),
    h(TestCard, { name: 'header', title: 'Fern', header: { className: 'overflow-hidden' } }),
    h(TestCard, { name: 'borderless', title: 'Fern', className: 'border-0' }),
    h(
      Card,
      { 'data-testid': 'second' },
      h(CardContent, null, 'A picture'),
      h(CardHeader, null, h(CardTitle, null, 'Fern')),
      h(CardDescription, null, 'After the picture'),
    ),
    h(Many),
    h(Toaster),
  )
}

createRoot(document.getElementById('root')).render(h(Garden))
