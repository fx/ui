/**
 * Bytes per file and measure, such as `sizes['core.js'].gzip`.
 * @typedef {Record<string, Record<string, number>>} Sizes
 */

/** Compressors differ slightly between runtime versions. */
const TOLERANCE = 0.01

/**
 * One line per file or measure that is new, gone, or more than 1% away from its recorded size.
 * @param {Sizes} recorded
 * @param {Sizes} measured
 * @returns {string[]}
 */
export function compareSizes(recorded, measured) {
  const files = [...new Set([...Object.keys(recorded), ...Object.keys(measured)])].sort()
  return files.flatMap((file) => {
    const before = recorded[file]
    const now = measured[file]
    if (!before) return [`${file} is not in the record`]
    if (!now) return [`${file} is in the record but was not built`]
    const measures = [...new Set([...Object.keys(before), ...Object.keys(now)])]
    return measures.flatMap((measure) => {
      const was = before[measure] ?? 0
      const bytes = now[measure]
      if (bytes === undefined) return [`${file} ${measure} is in the record but was not measured`]
      if (measure in before && Math.abs(bytes - was) <= was * TOLERANCE) return []
      const change = was === 0 ? 'new' : `${(((bytes - was) / was) * 100).toFixed(1)}%`
      return [`${file} ${measure}: ${was} -> ${bytes} bytes (${change})`]
    })
  })
}
