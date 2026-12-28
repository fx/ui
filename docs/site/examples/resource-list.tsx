import { type ResourceField, ResourceList } from '@fx/ui'

interface Plant {
  id: number
  name: string
  location: string
}

const plants: Plant[] = [
  { id: 1, name: 'Thai basil', location: 'Greenhouse' },
  { id: 2, name: 'Sugar snap pea', location: 'Raised bed' },
  { id: 3, name: 'Lemon thyme', location: 'Greenhouse' },
  { id: 4, name: 'Red chard', location: 'Raised bed' },
]

const fields: ResourceField<Plant>[] = [
  { id: 'name', label: 'Plant' },
  { id: 'location', label: 'Location', filter: true },
]

export default function PlantList() {
  return <ResourceList label="plants" items={plants} fields={fields} />
}
