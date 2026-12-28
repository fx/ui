// One list, whose kind, place and options come from the address.
import {
  Button,
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxSearch,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  ResourceFilters,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@fx/ui'
import { createElement as h, useState } from 'react'
import { createRoot } from 'react-dom/client'

const query = new URLSearchParams(location.search)
const kind = query.get('kind')
const className = query.get('class') ?? undefined

const labels = {
  short: ['Fern', 'Ivy', 'Rose'],
  long: ['Fern', 'A climbing rose that flowers twice a year if someone cuts it back in the summer'],
  word: ['Fern', 'Taumatawhakatangihangakoauauotamatea'.repeat(3)],
  many: Array.from({ length: 60 }, (_, index) => `Plant ${index + 1}`),
}
const items = labels[query.get('items') ?? 'short']

document.documentElement.dir = query.get('dir') ?? 'ltr'

// Widths that the page chose, for the popup.
const sheet = new CSSStyleSheet()
sheet.replaceSync('.tiny { width: 65px } .narrow { width: 128px } .wide { width: 384px }')
document.adoptedStyleSheets = [sheet]

const width = { width: '100%' }
const icon = h('svg', { viewBox: '0 0 16 16', 'aria-hidden': true }, h('circle', { r: 4 }))

function Menu({ trigger, children }) {
  return h(
    DropdownMenu,
    null,
    h(DropdownMenuTrigger, { 'aria-label': 'Plant', ...trigger }),
    h(
      DropdownMenuContent,
      { className },
      children ?? items.map((name) => h(DropdownMenuItem, { key: name }, name)),
    ),
  )
}

const textTrigger = (variant) => ({
  render: h(Button, { variant, style: width }),
  children: 'Plant',
})

function IconSelect({ value }) {
  return h(
    Select,
    { defaultValue: 'Ivy' },
    h(
      SelectTrigger,
      { 'aria-label': 'Plant', style: { width: 'fit-content' } },
      icon,
      value && h(SelectValue, value),
    ),
    h(
      SelectContent,
      null,
      items.map((name) => h(SelectItem, { key: name, value: name }, name)),
    ),
  )
}

function PlantSelect({ content, trigger, placeholder = 'Plant', ...props }) {
  return h(
    Select,
    props,
    h(SelectTrigger, { 'aria-label': 'Plant', ...trigger }, h(SelectValue, { placeholder })),
    h(
      SelectContent,
      { className, ...content },
      items.map((name) => h(SelectItem, { key: name, value: name }, name)),
    ),
  )
}

function PlantCombobox({ input, chips, ...props }) {
  return h(
    Combobox,
    { items, ...props },
    h(
      ComboboxInput,
      { 'aria-label': 'Plant', placeholder: 'Plant', className: 'w-full', ...input },
      chips && h(ComboboxChips, null, (name) => h(ComboboxChip, { key: name }, name)),
    ),
    h(
      ComboboxContent,
      { className },
      props.variant === 'dropdown' && h(ComboboxSearch, { 'aria-label': 'Search' }),
      h(ComboboxEmpty),
      h(ComboboxList, null, (name) => h(ComboboxItem, { key: name, value: name }, name)),
    ),
  )
}

function Filters() {
  const [view, setView] = useState({})
  return h(ResourceFilters, {
    label: 'plants',
    items: items.map((name) => ({ id: name, name })),
    fields: [{ id: 'name', label: 'Plant', filter: { search: query.has('search') } }],
    view,
    onViewChange: setView,
    search: false,
  })
}

const kinds = {
  menu: () => h(Menu, { trigger: textTrigger('outline') }),
  'ghost menu': () => h(Menu, { trigger: textTrigger('ghost') }),
  icon: () => h(Menu, { trigger: { render: h(Button, { size: 'icon' }), children: icon } }),
  'icon with a hidden text': () =>
    h(Menu, {
      trigger: {
        render: h(Button, { size: 'icon' }),
        children: [icon, h('span', { key: 'text', className: 'sr-only' }, 'Plant')],
      },
    }),
  'menu with a submenu': () =>
    h(
      Menu,
      { trigger: textTrigger('outline') },
      h(DropdownMenuItem, null, 'Water'),
      h(
        DropdownMenuSub,
        null,
        h(DropdownMenuSubTrigger, null, 'Move to'),
        h(DropdownMenuSubContent, null, h(DropdownMenuItem, null, 'Balcony')),
      ),
    ),
  'menu with long labels': () =>
    h(
      Menu,
      { trigger: textTrigger('outline') },
      h(DropdownMenuLabel, null, items[1]),
      h(DropdownMenuItem, null, icon, items[1], h(DropdownMenuShortcut, null, 'Ctrl K')),
      h(DropdownMenuCheckboxItem, null, items[1]),
      h(DropdownMenuRadioGroup, null, h(DropdownMenuRadioItem, { value: 'long' }, items[1])),
      h(DropdownMenuSub, null, h(DropdownMenuSubTrigger, null, items[1])),
    ),
  'menu with several keys': () =>
    h(
      Menu,
      { trigger: textTrigger('outline') },
      h(DropdownMenuItem, null, 'Save', h(DropdownMenuShortcut, null, 'Ctrl K, Ctrl Shift S')),
      h(DropdownMenuItem, null, icon, 'Cut', h(DropdownMenuShortcut, null, 'Ctrl X')),
    ),
  'menu with short keys': () =>
    h(
      Menu,
      { trigger: textTrigger('outline') },
      h(DropdownMenuItem, null, 'Go', h(DropdownMenuShortcut, null, 'A B C D')),
    ),
  'menu with every item': () =>
    h(
      Menu,
      { trigger: textTrigger('outline') },
      h(DropdownMenuItem, null, 'Water', h(DropdownMenuShortcut, null, 'W')),
      h(DropdownMenuCheckboxItem, { defaultChecked: true }, 'Shade'),
      h(DropdownMenuCheckboxItem, null, 'Pot'),
      h(
        DropdownMenuItem,
        { variant: 'destructive' },
        icon,
        'Remove',
        h(DropdownMenuShortcut, null, 'Del'),
      ),
    ),
  select: () => h(PlantSelect),
  'icon select': () => h(IconSelect),
  'icon select with a hidden value': () => h(IconSelect, { value: { className: 'sr-only' } }),
  'icon select without its value': () => h(IconSelect, { value: { hidden: true } }),
  'icon dropdown': () =>
    h(PlantCombobox, {
      variant: 'dropdown',
      input: {
        className: 'w-auto',
        render: h(Button, { variant: 'ghost', size: 'icon' }, icon),
      },
    }),
  'select without a value': () => h(PlantSelect, { placeholder: '' }),
  'dropdown without a value': () =>
    h(PlantCombobox, { variant: 'dropdown', input: { placeholder: '' } }),
  'select of several': () => h(PlantSelect, { multiple: true, defaultValue: ['Ivy'] }),
  'select as wide as its values': () =>
    h(PlantSelect, { multiple: true, trigger: { style: { width: 'fit-content' } } }),
  'centred select': () => h(PlantSelect, { content: { align: 'center' } }),
  'select at its end': () => h(PlantSelect, { content: { align: 'end' } }),
  'select above': () => h(PlantSelect, { content: { side: 'top' } }),
  'item-aligned select': () =>
    h(PlantSelect, { content: { position: 'item-aligned' }, defaultValue: 'Ivy' }),
  combobox: () => h(PlantCombobox),
  'small combobox': () => h(PlantCombobox, { size: 'xs' }),
  'invalid combobox': () => h(PlantCombobox, { input: { 'aria-invalid': true } }),
  'combobox of several': () =>
    h(PlantCombobox, { multiple: true, defaultValue: ['Ivy'], chips: true }),
  dropdown: () => h(PlantCombobox, { variant: 'dropdown' }),
  'small dropdown': () => h(PlantCombobox, { variant: 'dropdown', size: 'xs' }),
  'dropdown of several': () =>
    h(PlantCombobox, { variant: 'dropdown', multiple: true, defaultValue: ['Ivy'] }),
  filter: () => h(Filters),
  tooltip: () =>
    h(
      Tooltip,
      { open: true },
      h(TooltipTrigger, { 'aria-label': 'Plant', ...textTrigger('outline') }),
      h(TooltipContent, null, 'Once a week'),
    ),
  popover: () =>
    h(
      Popover,
      null,
      h(PopoverTrigger, { 'aria-label': 'Plant', ...textTrigger('outline') }),
      h(PopoverContent, { className }, 'A fern'),
    ),
}

const place = {
  position: 'absolute',
  left: Number(query.get('left') ?? 200),
  top: Number(query.get('top') ?? 100),
  width: Number(query.get('width') ?? 240),
}

createRoot(document.getElementById('root')).render(h('main', { style: place }, kinds[kind]()))
