import {
  Button,
  ConfirmDialog,
  CopyButton,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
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
    location.hash === '#welcome' && h(ToastOnMount),
    h(Toaster),
  )
}

createRoot(document.getElementById('root')).render(h(Page))
