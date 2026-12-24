import { assertType, describe, it } from 'vitest'
import {
  applyResourceView,
  Page,
  type ResourceField,
  ResourceFilters,
  ResourceList,
  type ResourceView,
} from '@/index'

interface Plant {
  id: string
  name: string
  height?: number | null
  bed: { name: string }
}
const plants: Plant[] = []

describe('ResourceField', () => {
  it('reads properties with a value it can show, and anything through value', () => {
    assertType<ResourceField<Plant>[]>([
      { id: 'name', label: 'Name' },
      { id: 'height', label: 'Height', sort: (a, b) => a.name.length - b.name.length },
      { id: 'bed', label: 'Bed', value: (plant) => plant.bed.name },
    ])
  })

  it('rejects other names without value', () => {
    // @ts-expect-error an object cannot be shown without `value`
    assertType<ResourceField<Plant>>({ id: 'bed', label: 'Bed' })
    // @ts-expect-error not a property
    assertType<ResourceField<Plant>>({ id: 'colour', label: 'Colour' })
  })
})

describe('ResourceKey', () => {
  it('needs a value it can show in every kind of item', () => {
    type Note = { id: number; value: string } | { id: number; value: { label: string } }
    assertType<ResourceField<Note>>({ id: 'id', label: 'Id' })
    // @ts-expect-error an object in some items
    assertType<ResourceField<Note>>({ id: 'value', label: 'Value' })
  })
})

describe('pattern props', () => {
  it('infers the item', () => {
    assertType(
      <ResourceList
        label="Plants"
        items={plants}
        fields={[
          { id: 'name', label: 'Name', render: (plant) => plant.name },
          { id: 'bed', label: 'Bed', value: (plant) => plant.bed.name },
        ]}
        itemHref={(plant) => `/plants/${plant.id}`}
        onViewChange={(view) => assertType<ResourceView>(view)}
      />,
    )
    assertType<Plant[]>(applyResourceView(plants, [{ id: 'name', label: 'Name' }], {}))
  })

  it('needs an id on list items', () => {
    // @ts-expect-error the item has no id
    assertType(<ResourceList label="Plants" items={[{ name: 'Fern' }]} fields={[]} />)
  })

  it('needs a view for the filters alone', () => {
    // @ts-expect-error no view
    assertType(<ResourceFilters label="Plants" items={plants} fields={[]} />)
  })

  it('gives onNavigate the address and the event', () => {
    assertType(
      <Page
        title={<b>Plants</b>}
        width="narrow"
        onNavigate={(href, event) => {
          assertType<string>(href)
          event.preventDefault()
        }}
      />,
    )
  })
})
