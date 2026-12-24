import {
  Button,
  Card,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Combobox,
  ComboboxInput,
  CommandBlock,
  DateRangeFields,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  Input,
  Prose,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  Toggle,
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
    h(Textarea, { 'aria-label': 'Notes' }),
    h(Toggle, { variant: 'outline' }, 'Outline toggle'),
    h(CommandBlock, { commands: ['make all'] }),
    h(Combobox, { items: ['red', 'blue'] }, h(ComboboxInput, { 'aria-label': 'Paint' })),
    h(
      Combobox,
      { items: ['oak', 'elm'], variant: 'dropdown' },
      h(ComboboxInput, { 'aria-label': 'Wood' }),
    ),
    h(Prose, null, h('p', null, 'Press ', h('kbd', null, 'Enter'), '.')),
  )
}

function Panel() {
  return h(
    Collapsible,
    null,
    h(CollapsibleTrigger, null, 'More'),
    h(CollapsibleContent, null, h('p', { className: 'p-6' }, 'Hidden text')),
  )
}

function Menu() {
  return h(
    DropdownMenu,
    null,
    h(DropdownMenuTrigger, null, 'Menu'),
    h(
      DropdownMenuContent,
      null,
      h(
        DropdownMenuSub,
        null,
        h(DropdownMenuSubTrigger, null, 'Share'),
        h(DropdownMenuSubContent, null, h(DropdownMenuItem, null, 'By link')),
      ),
    ),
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
        h(DialogTrigger, { render: h(Button) }, 'Open'),
        h(
          DialogContent,
          null,
          h(DialogTitle, null, 'Dialog'),
          h(DialogDescription, null, 'With a select.'),
          h(SizeSelect),
        ),
      ),
      h(Panel),
      h(Menu),
    ),
    h('section', { key: 'plain', id: 'plain' }, h(Samples)),
    h('section', { key: 'in-card', id: 'in-card' }, h(Card, null, h(Samples))),
    h(
      'section',
      { key: 'painted', id: 'painted', className: 'bg-background text-foreground' },
      h(Samples),
    ),
  ]
}

createRoot(document.getElementById('root')).render(h(Page))
