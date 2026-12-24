import { describe, expect, it } from 'vitest'
import {
  applyResourceView,
  filterChoices,
  type ResourceField,
  type ResourceView,
} from '../resource'
import { fields, type Plant, plants } from './plants'

const ids = (view: ResourceView, from = fields) =>
  applyResourceView(plants, from, view).map(({ id }) => id)
const field = (id: string) =>
  fields.find((candidate) => candidate.id === id) as ResourceField<Plant>
const change = (id: string, changes: Partial<ResourceField<Plant>>) =>
  fields.map((candidate) =>
    candidate.id === id ? ({ ...candidate, ...changes } as ResourceField<Plant>) : candidate,
  )

describe('applyResourceView', () => {
  it('returns a new array with everything in the given order for an empty view', () => {
    const result = applyResourceView(plants, fields, {})
    expect(result).toEqual(plants)
    expect(result).not.toBe(plants)
  })

  it('does not change its input', () => {
    const items = Object.freeze([...plants])
    applyResourceView(items, fields, { sort: { field: 'name', direction: 'desc' } })
    expect(items).toEqual(plants)
  })

  describe('search', () => {
    it.each([
      ['ignores case and outer space', '  FERN ', [1, 3]],
      ['needs every word, in any field', 'fern north', [1]],
      ['finds option labels', 'full sun', [2]],
      ['finds a value outside the options', 'moon', [4]],
      ['does not find the raw value of an option', 'high', []],
      ['finds formatted dates', '2025', [4]],
      ['finds booleans as shown', 'yes', [2]],
      ['finds numbers', '1200', [3]],
      ['finds entries of an array', 'pot', [1, 4]],
      ['treats blank text as no search', '  ', [1, 2, 3, 4]],
    ])('%s', (_, search, expected) => {
      expect(ids({ search })).toEqual(expected)
    })

    it('skips fields that opt out and includes hidden ones', () => {
      expect(ids({ search: 'north' }, change('bed', { search: false }))).toEqual([])
      expect(ids({ search: 'north' }, change('bed', { hidden: true }))).toEqual([1])
    })
  })

  describe('filters', () => {
    it.each<[string, ResourceView['filters'], number[]]>([
      ['any value of a field', { light: ['low', 'high'] }, [1, 2]],
      ['every field', { light: ['low', 'high'], edible: ['true'] }, [2]],
      ['any entry of an array', { tags: ['pot'] }, [1, 4]],
      ['no value', { bed: [''] }, [2, 3]],
      ['no value for an empty array', { tags: [''] }, [2]],
      ['no value or a value', { bed: ['', 'South'] }, [2, 3, 4]],
      ['nothing for an empty list', { light: [] }, [1, 2, 3, 4]],
      ['nothing for an unknown field', { colour: ['red'], toString: ['x'] }, [1, 2, 3, 4]],
    ])('matches %s', (_, filters, expected) => {
      expect(ids({ filters: filters ?? {} })).toEqual(expected)
    })
  })

  describe('sort', () => {
    it.each([
      ['text by number and without case', 'name', [4, 2, 3, 1], [1, 3, 2, 4]],
      ['options in their order, others after them', 'light', [1, 3, 2, 4], [4, 2, 3, 1]],
      ['numbers, empty last', 'height', [4, 1, 3, 2], [3, 1, 4, 2]],
      ['dates, empty last', 'planted', [4, 1, 2, 3], [2, 1, 4, 3]],
      ['booleans, and keeps the order of equals', 'edible', [1, 3, 4, 2], [2, 1, 3, 4]],
      ['arrays, empty last', 'tags', [4, 3, 1, 2], [1, 3, 4, 2]],
      ['nothing for an unknown field', 'colour', [1, 2, 3, 4], [1, 2, 3, 4]],
    ])('sorts %s', (_, id, ascending, descending) => {
      expect(ids({ sort: { field: id, direction: 'asc' } })).toEqual(ascending)
      expect(ids({ sort: { field: id, direction: 'desc' } })).toEqual(descending)
    })

    it('reverses an own comparison, with empty values last', () => {
      const byLength = change('bed', { sort: (a, b) => a.id - b.id })
      expect(ids({ sort: { field: 'bed', direction: 'asc' } }, byLength)).toEqual([1, 4, 2, 3])
      expect(ids({ sort: { field: 'bed', direction: 'desc' } }, byLength)).toEqual([4, 1, 3, 2])
    })
  })

  it('reads derived values', () => {
    const derived: ResourceField<Plant>[] = [
      { id: 'initial', label: 'Initial', value: ({ name }) => name[0] },
    ]
    expect(ids({ filters: { initial: ['F'] } }, derived)).toEqual([1, 3])
  })

  it('treats an invalid date or number as empty', () => {
    const items = [
      { id: 1, at: new Date('?'), size: Number.NaN },
      { id: 2, at: new Date(), size: 1 },
    ]
    const own: ResourceField<(typeof items)[number]>[] = [
      { id: 'at', label: 'At' },
      { id: 'size', label: 'Size' },
    ]
    for (const id of ['at', 'size'])
      expect(applyResourceView(items, own, { sort: { field: id, direction: 'asc' } })[0]?.id).toBe(
        2,
      )
  })
})

describe('filterChoices', () => {
  it('offers the options in their order, then other values', () => {
    expect(filterChoices(field('light'), plants, []).map(({ label }) => label)).toEqual([
      'Shade lover',
      'Half sun',
      'Full sun',
      'moon',
    ])
  })

  it('offers the sorted values of the items, with None last', () => {
    expect(filterChoices(field('bed'), plants, [])).toEqual([
      { value: 'North', label: 'North' },
      { value: 'South', label: 'South' },
      { value: '', label: 'None' },
    ])
    expect(filterChoices(field('edible'), plants, []).map(({ label }) => label)).toEqual([
      'No',
      'Yes',
    ])
  })

  it('keeps offering active values that no item has', () => {
    expect(filterChoices(field('bed'), [], ['East', ''])).toEqual([
      { value: 'East', label: 'East' },
      { value: '', label: 'None' },
    ])
  })
})
