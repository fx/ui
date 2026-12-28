// Every control that shows its focus, or its highlighted option, with a ring or a background.
import {
  Badge,
  Board,
  Button,
  Checkbox,
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxSearch,
  ConfirmDialog,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  Input,
  ResourceList,
  ResourceTree,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
  Slider,
  Switch,
  Textarea,
  TextBlock,
  Thread,
  ThreadExpander,
  ThreadItem,
  Toaster,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
  toast,
} from '@fx/ui'
import { createElement as h, useState } from 'react'
import { createRoot } from 'react-dom/client'

const fruits = ['Apple', 'Banana', 'Cherry']
const lines = Array.from({ length: 200 }, (_, index) => h('p', { key: index }, `Line ${index + 1}`))

const plants = {
  label: 'plants',
  items: [{ id: 1, name: 'Fern', status: 'growing' }],
  fields: [
    { id: 'name', label: 'Name' },
    { id: 'status', label: 'Status', options: [{ value: 'growing', label: 'Growing' }] },
  ],
  itemHref: ({ id }) => `?plant=${id}`,
}

function Fruit({ label, input, search, className, ...props }) {
  return h(
    Combobox,
    { items: fruits, ...props },
    h(ComboboxInput, { 'aria-label': label, className: `w-64 ${className ?? ''}` }, input),
    h(
      ComboboxContent,
      null,
      search,
      h(ComboboxList, null, (fruit) => h(ComboboxItem, { key: fruit, value: fruit }, fruit)),
    ),
  )
}

function Menu() {
  return h(
    DropdownMenu,
    null,
    h(DropdownMenuTrigger, { render: h(Button) }, 'Menu'),
    h(
      DropdownMenuContent,
      null,
      h(DropdownMenuItem, null, 'Water'),
      h(DropdownMenuItem, null, 'Prune'),
      h(DropdownMenuCheckboxItem, null, 'Shade'),
      h(
        DropdownMenuRadioGroup,
        { defaultValue: 'clay' },
        h(DropdownMenuRadioItem, { value: 'stone' }, 'Stone'),
      ),
      h(
        DropdownMenuSub,
        null,
        h(DropdownMenuSubTrigger, null, 'Move to'),
        h(DropdownMenuSubContent, null, h(DropdownMenuItem, null, 'Balcony')),
      ),
      h(
        DropdownMenuSub,
        null,
        h(DropdownMenuSubTrigger, { nativeButton: true, render: h(Button) }, 'Copy to'),
        h(DropdownMenuSubContent, null, h(DropdownMenuItem, null, 'Kitchen')),
      ),
      h(DropdownMenuItem, null, 'Remove'),
    ),
  )
}

function Confirm() {
  const [open, setOpen] = useState(false)
  return [
    h(Button, { key: 'open', onClick: () => setOpen(true) }, 'Confirm'),
    h(
      ConfirmDialog,
      {
        key: 'dialog',
        open,
        onOpenChange: setOpen,
        title: 'Remove every plant?',
        confirmLabel: 'Remove',
        onConfirm: () => setOpen(false),
      },
      lines,
    ),
  ]
}

const sheet = (name, flush) =>
  h(
    Sheet,
    null,
    h(SheetTrigger, { render: h(Button) }, name),
    h(SheetContent, { flush }, h(SheetTitle, null, name), lines),
  )

function Page() {
  return h(
    'main',
    { className: 'flex w-3xl flex-col items-start gap-6 p-6' },
    h(ResourceList, plants),
    h(ResourceList, {
      ...plants,
      label: 'cut plants',
      search: false,
      items: [{ id: 1, name: 'Climbing rose '.repeat(40) }],
      fields: [{ id: 'name', label: 'Plant', longText: 'cut' }],
    }),
    h(Board, { ...plants, laneField: 'status' }),
    // Without anything to focus in it, it takes the focus itself.
    h(Board, {
      ...plants,
      id: 'still',
      label: 'still plants',
      laneField: 'status',
      itemHref: undefined,
      className: 'w-64',
    }),
    h(ResourceTree, { ...plants, itemChildren: () => undefined }),
    h(Badge, { render: h('a', { href: '#badge' }) }, 'Badge'),
    h(Toggle, null, 'Toggle'),
    h(ToggleGroup, { 'aria-label': 'Size' }, h(ToggleGroupItem, { value: 'large' }, 'Large')),
    h(Checkbox, { 'aria-label': 'Checkbox' }),
    h(Switch, { 'aria-label': 'Switch' }),
    h(Slider, { 'aria-label': 'Slider', defaultValue: [50], className: 'w-64' }),
    h(
      Thread,
      { 'aria-label': 'Notes' },
      h(ThreadItem, null, h(ThreadExpander, { count: 3, onExpand() {} })),
    ),
    h(Input, { 'aria-label': 'Input' }),
    h(Textarea, { 'aria-label': 'Textarea' }),
    h(TextBlock, {
      label: 'Log',
      text: 'Watered\n'.repeat(20),
      style: { height: 120, width: 256 },
    }),
    h(
      Select,
      null,
      h(SelectTrigger, { 'aria-label': 'Select', className: 'w-64' }, h(SelectValue)),
      h(
        SelectContent,
        null,
        fruits.map((fruit) => h(SelectItem, { key: fruit, value: fruit }, fruit)),
      ),
    ),
    h(
      Select,
      null,
      h(
        SelectTrigger,
        {
          'aria-label': 'Select button',
          className: 'w-64',
          render: h(Button, { variant: 'outline' }),
        },
        h(SelectValue),
      ),
    ),
    h(Fruit, { label: 'Combobox' }),
    h(Fruit, {
      label: 'Dropdown',
      variant: 'dropdown',
      search: h(ComboboxSearch, { 'aria-label': 'Search' }),
    }),
    h(Fruit, {
      label: 'Basket',
      multiple: true,
      defaultValue: ['Apple'],
      input: h(ComboboxChips, null, (fruit) => h(ComboboxChip, { key: fruit }, fruit)),
    }),
    h(Input, { 'aria-label': 'Own outline', className: 'outline-solid' }),
    h(Fruit, { label: 'Own focus', className: 'focus-within:outline-2' }),
    h(Menu),
    h(
      Dialog,
      null,
      h(DialogTrigger, { render: h(Button) }, 'Dialog'),
      h(DialogContent, null, h(DialogTitle, null, 'Dialog'), lines),
    ),
    h(Confirm),
    sheet('Sheet', false),
    sheet('Flush sheet', true),
    h(Button, { onClick: () => toast({ title: 'Saved', timeout: 0 }) }, 'Toast'),
    h(Toaster),
  )
}

createRoot(document.getElementById('root')).render(h(Page))
