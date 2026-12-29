import { Button, FormDialog, type FormField } from '@fx/ui'
import { useState } from 'react'

const fields = [
  { name: 'name', label: 'Variety', required: true },
  { name: 'notes', label: 'Notes', type: 'textarea', rows: 3 },
] as const satisfies readonly FormField[]

export default function EditVariety() {
  const [record, setRecord] = useState({ name: 'Lemon thyme', notes: 'Use a sunny bed.' })
  return (
    <div className="grid w-full justify-items-start gap-3">
      <strong>{record.name}</strong>
      <p>{record.notes}</p>
      <FormDialog
        title="Edit variety"
        description="Enter the label and notes for this variety."
        fields={fields}
        defaultValues={record}
        trigger={<Button>Edit variety</Button>}
        confirmDiscard
        onSubmit={({ name, notes }) => {
          const trimmed = name.trim()
          if (!trimmed) return { name: 'Enter a variety name.' }
          setRecord({ name: trimmed, notes })
          return undefined
        }}
      />
    </div>
  )
}
