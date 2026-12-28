// The simple controls in every size, alone and on the bar of a selected row.
import {
  Avatar,
  Badge,
  Button,
  Checkbox,
  Input,
  Progress,
  Switch,
  Textarea,
  TextLink,
  Toggle,
} from '@fx/ui'
import { createElement as h } from 'react'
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
  )
}

createRoot(document.getElementById('root')).render(h(Page))
