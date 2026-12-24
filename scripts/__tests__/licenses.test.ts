import { describe, expect, it } from 'vitest'
import { packageDir } from '../licenses'

describe('packageDir', () => {
  it.each([
    ['/ui/node_modules/clsx/dist/clsx.mjs', '/', '/ui/node_modules/clsx'],
    ['/ui/node_modules/@base-ui/react/index.js', '/', '/ui/node_modules/@base-ui/react'],
    ['/ui/node_modules/a/node_modules/b/index.js', '/', '/ui/node_modules/a/node_modules/b'],
    ['\0/ui/node_modules/react/index.js?commonjs-module', '/', '/ui/node_modules/react'],
    ['\0virtual:/ui/node_modules/react/index.js', '/', '/ui/node_modules/react'],
    ['/my\\dir/ui/node_modules/clsx/index.js', '/', '/my\\dir/ui/node_modules/clsx'],
    ['C:/ui/node_modules/clsx/dist/clsx.mjs', '\\', 'C:/ui/node_modules/clsx'],
    ['C:\\ui\\node_modules\\@base-ui\\react\\index.js', '\\', 'C:/ui/node_modules/@base-ui/react'],
    ['\0C:\\ui\\node_modules\\react\\index.js?commonjs-module', '\\', 'C:/ui/node_modules/react'],
  ])('finds the package of %j with separator %j', (file, separator, dir) => {
    expect(packageDir(file, separator)).toBe(dir)
  })

  it.each([
    ['/ui/src/core.ts', '/'],
    ['/ws/work\\node_modules\\demo/src/index.ts', '/'],
    ['C:\\ui\\src\\core.ts', '\\'],
  ])('finds none for %j with separator %j', (file, separator) => {
    expect(packageDir(file, separator)).toBeUndefined()
  })
})
