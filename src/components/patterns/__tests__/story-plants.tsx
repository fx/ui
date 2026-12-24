// Example data that the stories share.
import { Badge } from '@/components/ui/badge'
import type { ResourceField } from '../resource'

interface Plant {
  id: number
  name: string
  status: 'seedling' | 'growing' | 'resting'
  bed: string | null
  height: number
  planted: Date
}

const plants: Plant[] = [
  {
    id: 1,
    name: 'Fern',
    status: 'growing',
    bed: 'North',
    height: 45,
    planted: new Date(2026, 2, 14),
  },
  {
    id: 2,
    name: 'Climbing rose that has covered most of the wall behind the shed since last summer',
    status: 'resting',
    bed: 'South',
    height: 210,
    planted: new Date(2024, 9, 3),
  },
  {
    id: 3,
    name: 'Basil',
    status: 'seedling',
    bed: null,
    height: 6,
    planted: new Date(2026, 4, 2),
  },
  {
    id: 4,
    name: 'Lavender',
    status: 'growing',
    bed: 'South',
    height: 38,
    planted: new Date(2025, 3, 21),
  },
  {
    id: 5,
    name: 'Moss',
    status: 'growing',
    bed: 'North',
    height: 2,
    planted: new Date(2025, 10, 9),
  },
]

const statuses = [
  { value: 'seedling', label: 'Seedling' },
  { value: 'growing', label: 'Growing' },
  { value: 'resting', label: 'Resting' },
]

const plantFields: ResourceField<Plant>[] = [
  { id: 'name', label: 'Name' },
  {
    id: 'status',
    label: 'Status',
    filter: true,
    options: statuses,
    render: ({ status }) => (
      <Badge variant={status === 'growing' ? 'secondary' : 'outline'}>
        {statuses.find(({ value }) => value === status)?.label}
      </Badge>
    ),
  },
  { id: 'bed', label: 'Bed', filter: true },
  { id: 'height', label: 'Height (cm)', align: 'end' },
  { id: 'planted', label: 'Planted' },
]

export type { Plant }
export { plantFields, plants }
