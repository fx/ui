import {
  Button,
  FormDialog,
  type FormField,
  Page,
  PageSection,
  type ResourceField,
  ResourceList,
} from '@fx/ui'
import { useRef, useState } from 'react'

interface Seed {
  id: number
  name: string
  packets: number
}
const columns: ResourceField<Seed>[] = [
  { id: 'name', label: 'Variety' },
  { id: 'packets', label: 'Packets', sort: true },
]
const formFields = [
  { name: 'name', label: 'Variety', required: true },
  { name: 'packets', label: 'Packets', type: 'number', min: 1, required: true },
] as const satisfies readonly FormField[]

export default function SeedInventory() {
  const [seeds, setSeeds] = useState<Seed[]>([{ id: 1, name: 'Rainbow chard', packets: 4 }])
  const nextId = useRef(2)

  return (
    <Page
      render={<div />}
      title="Seed inventory"
      description="Keep a count of the packets available to borrow."
      actions={
        <FormDialog
          title="Add seed packets"
          fields={formFields}
          defaultValues={{ packets: 1 }}
          trigger={<Button>Add seeds</Button>}
          confirmDiscard
          onSubmit={({ name, packets }) => {
            const variety = name.trim()
            if (!variety) return { name: 'Enter a variety name.' }
            if (seeds.some((seed) => seed.name.toLowerCase() === variety.toLowerCase()))
              return { name: 'This variety is already in the inventory.' }
            const id = nextId.current++
            setSeeds((current) => [...current, { id, name: variety, packets }])
            return undefined
          }}
        />
      }
    >
      <PageSection title="Available seeds">
        <ResourceList label="seed varieties" items={seeds} fields={columns} />
      </PageSection>
    </Page>
  )
}
