import {
  Button,
  Card,
  DateRangeFields,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@fx/ui'
import { createElement as h } from 'react'
import { createRoot } from 'react-dom/client'

function SizeSelect() {
  return h(
    Select,
    { defaultValue: 'small' },
    h(SelectTrigger, { 'aria-label': 'Size' }, h(SelectValue)),
    h(
      SelectContent,
      null,
      ['small', 'large'].map((value) => h(SelectItem, { key: value, value }, value)),
    ),
  )
}

function Samples() {
  return h(
    'div',
    { className: 'flex flex-col gap-4 p-6' },
    h(Card, null, 'Card'),
    h(Button, null, 'Primary'),
    h(Button, { variant: 'outline' }, 'Outline'),
    h(Button, { variant: 'destructive' }, 'Delete'),
    h(Input, { 'aria-label': 'Invalid', 'aria-invalid': true }),
    h(DateRangeFields, { legend: 'Dates', value: { from: '', to: '' }, onChange() {} }),
    h(SizeSelect),
  )
}

function Page() {
  return [
    h(
      'main',
      { key: 'main' },
      h(Samples),
      h(Button, { variant: 'destructive', className: 'focus-visible:ring-ring/50' }, 'Custom ring'),
      h(
        Dialog,
        null,
        h(DialogTrigger, { asChild: true }, h(Button, null, 'Open')),
        h(
          DialogContent,
          null,
          h(DialogTitle, null, 'Dialog'),
          h(DialogDescription, null, 'With a select.'),
          h(SizeSelect),
        ),
      ),
    ),
    h('section', { key: 'plain', id: 'plain' }, h(Samples)),
    h(
      'section',
      { key: 'painted', id: 'painted', className: 'bg-background text-foreground' },
      h(Samples),
    ),
  ]
}

createRoot(document.getElementById('root')).render(h(Page))
