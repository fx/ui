import {
  Button,
  ConfirmDialog,
  CopyButton,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Toaster,
  ToggleGroup,
  ToggleGroupItem,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  toast,
} from '@fx/ui'
import { createElement as h, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'

const lines = (count) =>
  Array.from({ length: count }, (_, index) =>
    h('p', { key: index }, index === count - 1 ? 'Last line' : `Line ${index + 1}`),
  )

function Confirm({ name, count }) {
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState('')
  const [error, setError] = useState()
  const change = (next) => {
    setOpen(next)
    if (!next) setResult('Cancelled')
  }
  const confirm = () => {
    if (error) {
      setOpen(false)
      setResult('Confirmed')
    }
    setError('The first attempt failed.')
  }
  return h(
    'div',
    null,
    h(Button, { onClick: () => setOpen(true) }, name),
    h('output', { 'aria-label': `${name} result` }, result),
    h(
      ConfirmDialog,
      {
        open,
        onOpenChange: change,
        title: 'Remove every plant from the greenhouse and from all of its lists?',
        description: 'Their notes are removed too.',
        confirmLabel: 'Remove',
        onConfirm: confirm,
        error,
        showCloseButton: true,
      },
      lines(count),
    ),
  )
}

function TestSheet({ name, count, ...props }) {
  return h(
    Sheet,
    null,
    h(SheetTrigger, { render: h(Button) }, name),
    h(
      SheetContent,
      props,
      h(
        SheetHeader,
        props.flush ? { className: 'p-4' } : null,
        h(SheetTitle, null, 'Every plant in the greenhouse and on the balcony this year'),
        h(SheetDescription, null, 'In the order of their names.'),
      ),
      lines(count),
      h(SheetFooter, { className: 'mt-auto' }, h(SheetClose, { render: h(Button) }, 'Done')),
    ),
  )
}

/** Adds rows next to its button, without a render of the sheet around it. */
function Rows() {
  const [count, setCount] = useState(0)
  return [
    h(Button, { key: 'add', onClick: () => setCount(60) }, 'Add rows'),
    h(Button, { key: 'remove', onClick: () => setCount(0) }, 'Remove rows'),
    ...lines(count),
  ]
}

function GrowingSheet() {
  return h(
    Sheet,
    null,
    h(SheetTrigger, { render: h(Button) }, 'Growing'),
    h(SheetContent, null, h(SheetTitle, null, 'Rows in the greenhouse'), h(Rows)),
  )
}

/** Its effect runs before the one of the Toaster. */
function ToastOnMount() {
  useEffect(() => {
    toast({ title: 'Welcome', timeout: 0 })
  }, [])
  return null
}

function Alignment() {
  return h(
    ToggleGroup,
    { 'aria-label': 'Alignment', defaultValue: ['left'] },
    ['left', 'centre', 'right'].map((value) => h(ToggleGroupItem, { key: value, value }, value)),
  )
}

function Copies() {
  const [copied, setCopied] = useState('')
  const copy = async (text) => {
    // Only true during the click: a page may copy, or open a window, only then.
    if (!navigator.userActivation?.isActive) throw new Error('Not in a click')
    setCopied(text)
  }
  return h(
    'div',
    { id: 'copies' },
    h(CopyButton, { text: 'fern', copy }),
    h('output', { 'aria-label': 'Copied text' }, copied),
  )
}

/** A menu with items on both sides of the trigger of its submenu. */
function PlantMenu() {
  const [chosen, setChosen] = useState('')
  const item = (name) => h(DropdownMenuItem, { key: name, onClick: () => setChosen(name) }, name)
  return h(
    'div',
    null,
    h(
      DropdownMenu,
      null,
      h(DropdownMenuTrigger, { render: h(Button) }, 'Plant'),
      h(
        DropdownMenuContent,
        null,
        ['Water', 'Prune'].map(item),
        h(
          DropdownMenuSub,
          null,
          h(DropdownMenuSubTrigger, null, 'Move to'),
          h(DropdownMenuSubContent, null, ['Balcony', 'Kitchen', 'Garden'].map(item)),
        ),
        ['Rename', 'Remove'].map(item),
      ),
    ),
    h('output', { 'aria-label': 'Chosen' }, chosen),
  )
}

/** A popover with a tooltip and a dialog, whose portals are drawn inside its own. */
function PlantPopover() {
  const [log, setLog] = useState([])
  const add = (entry) => setLog((entries) => [...entries, entry])
  return h(
    'div',
    null,
    h(
      Popover,
      null,
      h(PopoverTrigger, { render: h(Button) }, 'Care'),
      h(
        PopoverContent,
        null,
        h(PopoverTitle, null, 'Care'),
        h(Button, { onClick: () => add('feed') }, 'Feed'),
        h(
          Tooltip,
          { onOpenChange: (open) => add(open ? 'tooltip opens' : 'tooltip closes') },
          h(TooltipTrigger, { render: h(Button), onClick: () => add('mist') }, 'Mist'),
          h(TooltipContent, null, 'Once a day'),
        ),
        h(
          Dialog,
          null,
          h(DialogTrigger, { render: h(Button) }, 'Repot'),
          h(
            DialogContent,
            null,
            h(DialogTitle, null, 'Choose a pot'),
            h(Button, { onClick: () => add('clay') }, 'Clay'),
          ),
        ),
      ),
    ),
    h('output', { id: 'care-log' }, log.join(', ')),
  )
}

/** A popover at the name of a plant, not at its trigger, until the name is a plain element. */
function AnchoredPopover() {
  const [anchored, setAnchored] = useState(true)
  return h(
    Popover,
    null,
    h(
      'div',
      { className: 'flex gap-2' },
      h(anchored ? PopoverAnchor : 'div', { id: 'plant-name', style: { width: '20rem' } }, 'Fern'),
      h(PopoverTrigger, { render: h(Button) }, 'Edit'),
    ),
    h(
      PopoverContent,
      null,
      h(PopoverTitle, null, 'Edit the fern'),
      h(Button, { onClick: () => setAnchored(false) }, 'Leave the name'),
    ),
  )
}

function showActions() {
  for (const [title, label] of [
    ['Short label', 'Undo'],
    ['Long label', 'Restore the previous version and reopen the file'],
  ]) {
    toast({ title, description: 'A plant changed.', timeout: 0, action: { label, onClick() {} } })
  }
}

function showStack() {
  for (const number of [1, 2, 3]) {
    toast({
      title: `Export ${number} failed`,
      description: 'The list of plants is too long. Choose fewer plants, or try again later today.',
      timeout: 0,
      action: { label: 'Retry', onClick() {} },
    })
  }
}

const sides = ['top', 'right', 'bottom', 'left']

function Page() {
  return h(
    'main',
    { className: 'flex flex-col items-start gap-2 p-6' },
    h(Confirm, { name: 'Long confirmation', count: 60 }),
    h(Confirm, { name: 'Short confirmation', count: 1 }),
    sides.map((side) => h(TestSheet, { key: side, name: `Long ${side}`, side, count: 60 })),
    sides.map((side) => h(TestSheet, { key: side, name: `Short ${side}`, side, count: 2 })),
    h(TestSheet, { name: 'Flush', side: 'bottom', flush: true, count: 60 }),
    h(GrowingSheet),
    h(Alignment),
    h(Copies),
    h(Button, { onClick: () => toast({ title: 'Saved', timeout: 1000 }) }, 'Save'),
    h(
      Button,
      { onClick: () => toast({ title: 'Failed', description: 'x'.repeat(300), timeout: 0 }) },
      'Fail',
    ),
    h(Button, { onClick: showStack }, 'Stack'),
    h(Button, { onClick: showActions }, 'Actions'),
    h(
      Dialog,
      null,
      h(DialogTrigger, { render: h(Button) }, 'Dialog'),
      h(
        DialogContent,
        null,
        h(DialogTitle, null, 'Dialog'),
        h(
          Button,
          {
            onClick: () =>
              toast({ title: 'Removed', timeout: 0, action: { label: 'Undo', onClick() {} } }),
          },
          'Remove',
        ),
      ),
    ),
    h(PlantMenu),
    h(PlantPopover),
    h(AnchoredPopover),
    location.hash === '#welcome' && h(ToastOnMount),
    h(Toaster),
  )
}

createRoot(document.getElementById('root')).render(h(Page))
