import type { GetManualChunk } from 'rollup'

/** Puts everything that more than one entry uses into one chunk. Rollup makes one for each combination. */
export const sharedChunk: GetManualChunk = (id, { getModuleInfo }) => {
  const users = new Set([id])
  let entries = 0
  // The set grows while the loop reads it.
  for (const user of users) {
    const info = getModuleInfo(user)
    if (info?.isEntry) entries++
    for (const importer of info?.importers ?? []) users.add(importer)
  }
  return entries > 1 ? 'shared' : undefined
}
