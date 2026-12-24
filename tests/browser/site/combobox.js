import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxSearch,
} from '@fx/ui'
import { createElement as h } from 'react'
import { createRoot } from 'react-dom/client'

const fruits = ['Apple', 'Banana', 'Blueberry', 'Cherry', 'Grape']

function options(search) {
  return h(
    ComboboxContent,
    null,
    search,
    h(ComboboxEmpty),
    h(ComboboxList, null, (fruit) => h(ComboboxItem, { key: fruit, value: fruit }, fruit)),
  )
}

const chips = h(ComboboxChips, null, (fruit) => h(ComboboxChip, { key: fruit }, fruit))

const control = (name, input, root) =>
  h(
    Combobox,
    { items: fruits, defaultValue: 'Apple', ...root },
    h(ComboboxInput, { 'aria-label': name, ...input }),
    options(),
  )

const orchard = h(
  'main',
  { className: 'flex flex-col items-start gap-4 p-6' },
  h(
    Combobox,
    { items: fruits },
    h(ComboboxInput, {
      'aria-label': 'Fruit',
      placeholder: 'Search fruits',
      className: 'w-full max-w-xs',
    }),
    options(),
  ),
  h(
    Combobox,
    { items: fruits, multiple: true, defaultValue: ['Apple', 'Cherry'] },
    h(ComboboxInput, { 'aria-label': 'Basket', className: 'w-full max-w-xs' }, chips),
    options(),
  ),
  h(
    Combobox,
    { items: fruits, variant: 'dropdown' },
    h(ComboboxInput, { 'aria-label': 'Snack', placeholder: 'Pick a snack' }),
    options(h(ComboboxSearch, { 'aria-label': 'Search snacks' })),
  ),
  control('Other parts', {
    children: [
      h('button', { key: 'help', type: 'button', disabled: true }, 'Help'),
      h('input', { key: 'code', 'aria-label': 'Code', 'aria-invalid': true }),
    ],
  }),
  control('Disabled', { disabled: true }),
  control('Disabled dropdown', { disabled: true }, { variant: 'dropdown' }),
  control('Invalid', { 'aria-invalid': true }),
  control('Invalid dropdown', { 'aria-invalid': true }, { variant: 'dropdown' }),
)

createRoot(document.getElementById('root')).render(orchard)
