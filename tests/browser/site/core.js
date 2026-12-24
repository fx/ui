import {
  Button,
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@fx/ui'
import { createElement as h, useState } from 'react'
import { createRoot } from 'react-dom/client'

function LightSelect() {
  return h(
    Select,
    { name: 'light', defaultValue: 'medium' },
    h(SelectTrigger, { 'aria-label': 'Light' }, h(SelectValue)),
    h(
      SelectContent,
      { position: 'item-aligned' },
      ['low', 'medium', 'bright'].map((value) => h(SelectItem, { key: value, value }, value)),
    ),
  )
}

function PlantForm({ onSave }) {
  const save = (event) => {
    event.preventDefault()
    onSave(Object.fromEntries(new FormData(event.currentTarget)))
  }
  return h(
    'form',
    { onSubmit: save, className: 'grid gap-4' },
    h(Label, { htmlFor: 'name' }, 'Name'),
    h(Input, { id: 'name', name: 'name', required: true }),
    h(LightSelect),
    h(Label, null, h(Checkbox, { name: 'indoor' }), 'Indoor'),
    h(DialogClose, null, 'Cancel'),
    h(Button, { type: 'submit' }, 'Save'),
  )
}

function Plants() {
  const [open, setOpen] = useState(false)
  const [saved, setSaved] = useState()
  const save = (values) => {
    setSaved(values)
    setOpen(false)
  }
  return h(
    'main',
    { className: 'flex flex-col gap-4 p-6 max-w-6xl' },
    h('h1', { className: 'text-2xl font-mono' }, 'Plants'),
    h(
      Dialog,
      { open, onOpenChange: setOpen },
      h(DialogTrigger, { asChild: true }, h(Button, null, 'Add plant')),
      h(
        DialogContent,
        null,
        h(
          DialogHeader,
          null,
          h(DialogTitle, null, 'Add a plant'),
          h(DialogDescription, null, 'It is listed below the button.'),
        ),
        h(PlantForm, { onSave: save }),
      ),
    ),
    h('output', null, saved && JSON.stringify(saved)),
  )
}

createRoot(document.getElementById('root')).render(h(Plants))
