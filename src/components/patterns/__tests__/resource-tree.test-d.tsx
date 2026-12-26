import { assertType, describe, expectTypeOf, it } from 'vitest'
import {
  type LoadState,
  ResourceTree,
  type ResourceTreeChange,
  type ResourceTreeChildren,
} from '@/index'

interface Bed {
  id: string
  name: string
  beds?: Bed[]
}
declare const beds: readonly Bed[]
const fields = [{ id: 'name', label: 'Name' }] as const

describe('ResourceTree', () => {
  it('takes the type of the items from `items`', () => {
    assertType(
      <ResourceTree
        label="Garden"
        items={beds}
        itemChildren={(bed) => {
          expectTypeOf(bed).toEqualTypeOf<Bed>()
          return bed.beds
        }}
        fields={fields}
        defaultOpen={['north']}
        onOpenChange={(open, change) => {
          expectTypeOf(open).toEqualTypeOf<string[]>()
          expectTypeOf(change).toEqualTypeOf<ResourceTreeChange<Bed>>()
        }}
      />,
    )
    const props = { label: 'Garden', items: beds, itemChildren: () => [], fields }
    // @ts-expect-error the ids of these items are texts
    assertType(<ResourceTree {...props} open={[1]} />)
  })

  it('takes children as a list, with their loading state, or not at all', () => {
    assertType<ResourceTreeChildren<Bed>>(beds)
    assertType<ResourceTreeChildren<Bed>>(undefined)
    assertType<ResourceTreeChildren<Bed>>({})
    assertType<ResourceTreeChildren<Bed>>({ items: beds, error: 'Closed', onRetry: () => {} })
    assertType<ResourceTreeChildren<Bed>>({} as LoadState)
    // @ts-expect-error children are items too
    assertType<ResourceTreeChildren<Bed>>([{ id: 'north' }])
  })
})
