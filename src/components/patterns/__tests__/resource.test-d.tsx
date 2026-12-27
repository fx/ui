import { useState } from 'react'
import { assertType, describe, it } from 'vitest'
import {
  applyResourceView,
  Page,
  type ResourceField,
  type ResourceFilter,
  ResourceFilters,
  ResourceList,
  type ResourceView,
  type ResourceViewChange,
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

describe('ResourceField settings of a list', () => {
  it('cuts or wraps a long text, and keeps a column to its content', () => {
    assertType<ResourceField<Plant>[]>([
      { id: 'id', label: 'Id', width: 'content' },
      { id: 'name', label: 'Name', longText: 'cut' },
      { id: 'height', label: 'Height', longText: 'wrap', width: 'content' },
    ])
    // @ts-expect-error no such setting
    assertType<ResourceField<Plant>>({ id: 'name', label: 'Name', longText: 'scroll' })
    // @ts-expect-error not a size
    assertType<ResourceField<Plant>>({ id: 'name', label: 'Name', width: 200 })
  })
})

describe('ResourceFilter', () => {
  it('is one of the two settings of a filter, or both', () => {
    const filter: ResourceFilter = { single: true, search: true }
    assertType<ResourceField<Plant>[]>([
      { id: 'name', label: 'Name', filter },
      { id: 'height', label: 'Height', filter: { single: true } },
      { id: 'id', label: 'Id', filter: {} },
    ])
    // @ts-expect-error no such setting
    assertType<ResourceField<Plant>>({ id: 'name', label: 'Name', filter: { multiple: true } })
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

  it('tells onViewChange the cause, which a handler may ignore', () => {
    function Plants() {
      const [view, setView] = useState<ResourceView>({})
      const props = { label: 'Plants', items: plants, fields: [], view }
      return (
        <>
          <ResourceList {...props} onViewChange={setView} />
          <ResourceFilters {...props} onViewChange={setView} />
        </>
      )
    }
    assertType(<Plants />)
    assertType(
      <ResourceList
        label="Plants"
        items={plants}
        fields={[]}
        onViewChange={(_, change) => {
          assertType<ResourceViewChange>(change)
          if (change.type === 'filter' || change.type === 'sort') assertType<string>(change.field)
          // @ts-expect-error a search has no field
          if (change.type === 'search') change.field
        }}
      />,
    )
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
