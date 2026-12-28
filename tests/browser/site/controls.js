// The simple controls in every size, alone and on the bar of a selected row.
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Avatar,
  Badge,
  Button,
  Checkbox,
  Input,
  Progress,
  Slider,
  Switch,
  Textarea,
  TextLink,
  Toggle,
} from '@fx/ui'
import { Fragment, createElement as h } from 'react'
import { createRoot } from 'react-dom/client'

const icon = h('svg', { viewBox: '0 0 1 1' })
const sizes = ['xs', 'sm', 'default', 'lg']

function Sizes() {
  return h(
    'div',
    { id: 'sizes', className: 'flex flex-wrap items-start gap-4 p-6' },
    sizes.map((size) => h(Button, { key: size, size, 'data-size': size }, size)),
    sizes.map((size) =>
      h(Button, { key: `${size}-icon`, size, 'data-size': size, 'aria-label': size }, icon),
    ),
    sizes
      .slice(1)
      .map((size) => h(Toggle, { key: `${size}-toggle`, size, 'data-size': size }, size)),
    ['icon-xs', 'icon-sm', 'icon', 'icon-lg'].map((size) =>
      h(Button, { key: size, size, 'data-square': size, 'aria-label': size }, icon),
    ),
    h(Input, { 'aria-label': 'Field', 'data-size': 'default', className: 'w-64' }),
  )
}

/** A pressed toggle has the bar of everything that is selected. Here it holds other parts. */
function Bar() {
  return h(
    Toggle,
    {
      id: 'bar',
      defaultPressed: true,
      nativeButton: false,
      render: h('div'),
      className: 'flex gap-4 p-6',
    },
    h('span', { className: 'text-muted-foreground' }, 'Secondary'),
    h('span', { className: 'text-destructive' }, 'Bad'),
    ['success', 'warning', 'info', 'destructive', 'default', 'outline'].map((variant) =>
      h(Badge, { key: variant, variant }, variant),
    ),
    h(Avatar, { label: 'Ada Lovelace', tone: 'inverse' }),
    ['default', 'destructive', 'outline', 'secondary', 'ghost', 'link'].map((variant) =>
      h(Button, { key: variant, variant }, variant),
    ),
    h(TextLink, { href: '#fern' }, 'Fern'),
    h(Toggle, { defaultPressed: true }, 'Nested'),
  )
}

function Notice({ description, ...props }) {
  return h(
    Alert,
    { role: 'note', ...props },
    h(AlertTitle, null, 'Title'),
    h(AlertDescription, description, 'Description'),
  )
}

const stacked = [Checkbox, Checkbox, Switch, Switch, Slider, Slider]

/** Small controls below each other, closer than a page should put them. */
function Stack() {
  return h(
    'div',
    { id: 'stack', className: 'flex w-64 flex-col gap-1 p-6' },
    stacked.map((Control, index) =>
      h(Control, { key: index, 'aria-label': `Stacked ${index}`, 'data-stacked': index }),
    ),
  )
}

const types = ['text', 'search', 'number', 'date', 'time', 'datetime-local', 'file']

function Types() {
  return h(
    'div',
    { id: 'types', className: 'flex flex-col gap-2 p-6' },
    types.map((type) => h(Input, { key: type, type, 'aria-label': type })),
    h(Input, { id: 'large', 'aria-label': 'Large', className: 'text-2xl' }),
  )
}

/** Each control that can be invalid, twice valid and once not: they differ in nothing else. */
function Validity() {
  const kinds = {
    input: [Input, {}],
    date: [Input, { type: 'date' }],
    textarea: [Textarea, {}],
    checkbox: [Checkbox, {}],
    button: [Button, { children: 'Save' }],
    'destructive button': [Button, { variant: 'destructive', children: 'Delete' }],
    switch: [Switch, {}],
    'switch that is on': [Switch, { defaultChecked: true }],
    slider: [Slider, { className: 'w-40' }],
  }
  return h(
    'div',
    { id: 'validity', className: 'flex flex-col items-start gap-6 p-6' },
    Object.entries(kinds).flatMap(([kind, [Control, props]]) =>
      ['valid', 'twin', 'invalid'].map((state) =>
        h(Control, {
          key: kind + state,
          'aria-label': kind,
          'data-kind': `${kind} ${state}`,
          'aria-invalid': state === 'invalid' || undefined,
          ...props,
        }),
      ),
    ),
  )
}

/** Buttons of each kind on the bars, valid and invalid. */
const onBars = (bar) =>
  h(
    'div',
    { key: bar, 'data-bar': bar, className: `flex gap-4 p-6 ${bar}` },
    ['default', 'destructive', 'outline', 'secondary', 'ghost', 'link'].flatMap((variant) =>
      [undefined, true].map((invalid) =>
        h(
          Button,
          {
            key: `${variant}${invalid}`,
            variant,
            'aria-invalid': invalid,
            'data-variant': variant,
          },
          variant,
        ),
      ),
    ),
  )

/** What has an unfilled part, on the bars. */
const tracksOnBars = (bar) =>
  h(
    'div',
    { key: bar, 'data-track-bar': bar, className: `flex gap-4 p-6 ${bar}` },
    h(Progress, { 'aria-label': 'Progress', value: 40, className: 'w-32' }),
    h(Slider, { 'aria-label': 'Slider', defaultValue: [40], className: 'w-32' }),
    h(Switch, { 'aria-label': 'Switch' }),
  )

function Badges() {
  const both = h(Fragment, null, icon, 'Watered')
  return h(
    'div',
    { id: 'badges', className: 'flex flex-col items-start gap-2 p-6' },
    h(Badge, { 'data-badge': 'icon' }, icon),
    h(Badge, { 'data-badge': 'icon' }, h(Fragment, null, icon)),
    h(Badge, {
      'data-badge': 'icon',
      render: h('a', { href: '#icon', 'aria-label': 'Icon' }, icon),
    }),
    h(Badge, {
      'data-badge': 'icon',
      render: (props) => h('a', { ...props, href: '#own-icon', 'aria-label': 'Icon' }, icon),
    }),
    h(Badge, { 'data-badge': 'text' }, icon, 'Watered'),
    h(
      Badge,
      {
        'data-badge': 'text',
        render: ({ children, ...props }) => h('b', props, children, 'Watered'),
      },
      icon,
    ),
    h(Badge, { 'data-badge': 'text' }, both),
    h(Badge, { 'data-badge': 'text', render: h('a', { href: '#text' }, both) }),
  )
}

function Page() {
  return h(
    'main',
    null,
    h(Sizes),
    h(
      'div',
      { className: 'flex flex-col items-start gap-8 p-6' },
      h(Button, { className: 'tall' }, 'Tall'),
      h(Button, { variant: 'secondary' }, 'Secondary action'),
      h(Button, { variant: 'outline' }, 'Outline action'),
      h('div', { className: 'narrow' }, h(Button, { className: 'wraps' }, 'Water the ferns now')),
      h(Checkbox, { 'aria-label': 'Checkbox' }),
      h(Switch, { 'aria-label': 'Switch' }),
      h(Switch, { 'aria-label': 'Small switch', size: 'sm' }),
      h(Input, { 'aria-label': 'Invalid', 'aria-invalid': true, placeholder: 'Placeholder' }),
      h(Textarea, { 'aria-label': 'Notes' }),
      h(Progress, { 'aria-label': 'Progress', value: 40 }),
      h(Toggle, { defaultPressed: true }, 'Pressed'),
      h('p', { id: 'text' }, 'Text'),
      h('p', { id: 'own-text', className: 'text-sm' }, 'Text'),
    ),
    h(Bar),
    h(Stack),
    h(Types),
    h(Validity),
    h(Badges),
    ['bar-highlight', 'bar-selected'].map(onBars),
    ['bar-highlight', 'bar-selected'].map(tracksOnBars),
    h(Notice, { id: 'plain-alert' }),
    h(Notice, { variant: 'warning', id: 'alert' }),
    h(Notice, { variant: 'warning', id: 'own-colour', description: { className: 'text-info' } }),
    h('p', { id: 'info', className: 'text-info' }, 'Info'),
  )
}

createRoot(document.getElementById('root')).render(h(Page))
