import type { ResourceField } from '../resource'

export interface Plant {
  id: number
  name: string
  light: 'low' | 'medium' | 'high' | 'moon'
  bed?: string | null
  tags: string[]
  height: number | null
  planted: Date | null
  edible: boolean
}

export const plants: Plant[] = [
  {
    id: 1,
    name: 'Fern 10',
    light: 'low',
    bed: 'North',
    tags: ['shade', 'pot'],
    height: 30,
    planted: new Date(2026, 2, 14),
    edible: false,
  },
  {
    id: 2,
    name: 'basil',
    light: 'high',
    bed: '',
    tags: [],
    height: null,
    planted: new Date(2026, 4, 2),
    edible: true,
  },
  {
    id: 3,
    name: 'Fern 9',
    light: 'medium',
    bed: null,
    tags: ['shade'],
    height: 1200,
    planted: null,
    edible: false,
  },
  {
    id: 4,
    name: 'Älpine rose',
    light: 'moon',
    bed: 'South',
    tags: ['pot'],
    height: 9,
    planted: new Date(2025, 11, 24),
    edible: false,
  },
]

export const fields: ResourceField<Plant>[] = [
  { id: 'name', label: 'Name' },
  {
    id: 'light',
    label: 'Light',
    filter: true,
    options: [
      { value: 'low', label: 'Shade lover' },
      { value: 'medium', label: 'Half sun' },
      { value: 'high', label: 'Full sun' },
    ],
  },
  { id: 'bed', label: 'Bed', filter: true },
  { id: 'tags', label: 'Tags', filter: true },
  { id: 'height', label: 'Height', align: 'end' },
  { id: 'planted', label: 'Planted' },
  { id: 'edible', label: 'Edible', filter: true },
]
