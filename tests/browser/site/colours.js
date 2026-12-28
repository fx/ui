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
  TextBlock,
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
    h(TextBlock, { text: 'Fern' }),
    h(Combobox, { items: ['red', 'blue'] }, h(ComboboxInput, { 'aria-label': 'Paint' })),
    h(
      Combobox,
      { items: ['oak', 'elm'], variant: 'dropdown' },
      h(ComboboxInput, { 'aria-label': 'Wood' }),
    ),
    h(Prose, null, h('p', null, 'Press ', h('kbd', null, 'Enter'), '.')),
  )
}

function SelectDialog() {
  return h(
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

/** Every kind of text that Prose styles. */
function Article() {
  return h(
    Prose,
    null,
    h('h1', null, 'Ferns ', h('strong', null, 'indoors')),
    h('p', { className: 'lead' }, 'They like ', h('em', null, 'shade'), '.'),
    h(
      'p',
      null,
      'Water ',
      h('strong', null, 'often'),
      ', see ',
      h('a', { href: '#ferns' }, 'the list'),
      ', run ',
      h('code', null, 'make rain'),
      ' or press ',
      h('kbd', null, 'Enter'),
      '.',
    ),
    ['h2', 'h3', 'h4'].map((name) => h(name, { key: name }, 'Heading ', h('code', null, name))),
    h('ul', null, h('li', null, 'Light')),
    h('ol', null, h('li', null, 'Soil')),
    h('dl', null, h('dt', null, 'Frond'), h('dd', null, 'A leaf')),
    h(
      'blockquote',
      null,
      h('p', null, 'Keep it moist, with ', h('code', null, 'mist')),
      h('ul', null, h('li', null, 'Quoted light')),
      h('blockquote', null, h('p', null, 'Not wet')),
      h('p', { className: 'lead' }, 'Quoted lead'),
      h('figure', null, h('figcaption', null, 'Quoted caption')),
    ),
    h('pre', null, h('code', null, 'make rain')),
    h('hr'),
    h(
      'table',
      null,
      h('thead', null, h('tr', null, h('th', null, 'Name'))),
      h('tbody', null, h('tr', null, h('td', null, 'Maidenhair'))),
    ),
    h('figure', null, h('figcaption', null, 'A fern')),
  )
}

function Page() {
  return [
    h(
      'main',
      { key: 'main' },
      h(Samples),
      h(Button, { variant: 'destructive', className: 'custom' }, 'Custom focus'),
      h(SelectDialog),
      h(Panel),
      h(Menu),
    ),
    h('section', { key: 'plain', id: 'plain' }, h(Samples)),
    h('section', { key: 'in-card', id: 'in-card' }, h(Card, null, h(Samples))),
    h(
      'section',
      { key: 'painted', id: 'painted', className: 'bg-background text-foreground' },
      h(Samples),
      h(SelectDialog),
    ),
    h('section', { key: 'article', id: 'article' }, h(Article)),
    h(
      'section',
      { key: 'inverted-article', id: 'inverted-article' },
      h(Card, { className: 'bg-primary text-primary-foreground p-6' }, h(Article)),
    ),
  ]
}

createRoot(document.getElementById('root')).render(h(Page))
