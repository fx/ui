import { describe, expect, it } from 'vitest'
import { compareSizes } from '../compare-sizes.mjs'

const recorded = { 'core.js': { raw: 1000, gzip: 300 }, 'index.css': { raw: 500, gzip: 100 } }

describe('compareSizes', () => {
  it('accepts sizes within one percent either way', () => {
    const measured = { 'core.js': { raw: 1010, gzip: 297 }, 'index.css': { raw: 500, gzip: 100 } }
    expect(compareSizes(recorded, measured)).toEqual([])
  })

  it('reports growth and shrinkage beyond one percent', () => {
    const measured = { 'core.js': { raw: 1011, gzip: 296 }, 'index.css': { raw: 500, gzip: 100 } }
    expect(compareSizes(recorded, measured)).toEqual([
      'core.js raw: 1000 -> 1011 bytes (1.1%)',
      'core.js gzip: 300 -> 296 bytes (-1.3%)',
    ])
  })

  it('reports files that were added or are gone', () => {
    const measured = { 'core.js': recorded['core.js'], 'extra.js': { raw: 1, gzip: 1 } }
    expect(compareSizes(recorded, measured)).toEqual([
      'extra.js is not in the record',
      'index.css is in the record but was not built',
    ])
  })

  it('reports measures that were added or are gone', () => {
    const measured = { 'core.js': { raw: 1000, brotli: 250 }, 'index.css': recorded['index.css'] }
    expect(compareSizes(recorded, measured)).toEqual([
      'core.js gzip is in the record but was not measured',
      'core.js brotli: 0 -> 250 bytes (new)',
    ])
  })
})
