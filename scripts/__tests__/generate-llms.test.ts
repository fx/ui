// @vitest-environment node
import { join } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { readmeSection } from '../generate-llms'
import { renderReference } from '../llms-reference'

const src = join(import.meta.dirname, '../../src')

/** Describes a module that is not on disk, as if an entry exported these names from it. */
function render(names: string, source: string): string {
  const files = new Map([
    [join(src, 'example-entry.ts'), `export { ${names} } from './example'`],
    [join(src, 'example.tsx'), source],
  ])
  return renderReference(
    [['example', 'src/example-entry.ts']],
    (path) => files.get(path) ?? ts.sys.readFile(path),
  )
}

const plant = `
import { cva, type VariantProps } from 'class-variance-authority'
export const plantVariants = cva('', {
  variants: { size: { small: '', 'extra-large': '' }, tall: { true: '', false: '' } },
  defaultVariants: { size: 'extra-large' },
})
export interface PlantProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'>,
    VariantProps<typeof plantVariants> {
  /** Its common name. */
  name: string
  light?: 'sun' | 'shade' | undefined
}
/** A plant. */
export function Plant({ name, light = 'shade', size, tall, ...props }: PlantProps) {
  return <div className={plantVariants({ size, tall })} {...props} />
}
`

describe('renderReference', { timeout: 60_000 }, () => {
  it('describes the props of a component, but not those of its element', () => {
    const text = render('Plant, type PlantProps, plantVariants', plant)
    expect(text).toContain(
      [
        '### Plant, PlantProps',
        '',
        'A plant.',
        '',
        'Extends `<div>`, without `title`, `ref`.',
        '',
        '- `name: string` Its common name.',
        "- `light?: 'sun' | 'shade' = 'shade'`",
        "- `size?: 'small' | 'extra-large' = 'extra-large'`",
        '- `tall?: boolean`',
        '',
        '### plantVariants',
        '',
        '`plantVariants({ size, tall, className })` returns the classes of `Plant`.',
      ].join('\n'),
    )
    expect(text).not.toContain('onClick')
  })

  it('says when a component does not pass on its other props', () => {
    const source = plant.replace(', ...props }', ' }').replace(' {...props}', '')
    expect(render('Plant', source)).toContain('Takes only the props below.')
  })

  it('lists the props that Base UI adds, with unions in a fixed order', () => {
    const text = render(
      'Bed',
      `import { Dialog as Base } from '@base-ui/react/dialog'
      /** A bed. */
      export function Bed(props: React.ComponentPropsWithRef<typeof Base.Root>) {
        return <Base.Root {...props} />
      }`,
    )
    expect(text).toContain('Extends Base UI `Dialog.Root`.')
    expect(text).toContain("`modal?: 'trap-focus' | boolean`")
    expect(text).toContain('`onOpenChange?: (open: boolean, eventDetails: EventDetails) => void`')
    expect(text).not.toContain('actionsRef')
  })

  it('describes the functions attached to a function', () => {
    const source = `
      /** Waters the plants. */
      export function water(litres = 1): void {}
      /** Stops. */
      water.stop = (id?: string): void => {}`
    const text = render('water', source)
    expect(text).toContain('water(litres = 1): void')
    expect(text).toContain('water.stop(id?: string): void\n```\n\nStops.')
    expect(() => render('water', source.replace('/** Stops. */', ''))).toThrow(
      'water.stop has no description',
    )
  })

  it('includes the types that an exported type needs, also through another one', () => {
    const text = render(
      'type Garden',
      `type Bed = { soil: Soil }
      /** What the bed is filled with. */
      type Soil = 'clay' | 'sand'
      type Unrelated = 1
      export type Garden = { beds: Bed[] }`,
    )
    const [, unexported = ''] = text.split('Named above, but not exported:')
    expect(unexported).toContain('type Bed = { soil: Soil }')
    expect(unexported).toContain("/** What the bed is filled with. */\ntype Soil = 'clay' | 'sand'")
    expect(text).not.toContain('Unrelated')
  })

  it('fails when a component has no description', () => {
    expect(() => render('Plant', plant.replace('/** A plant. */', ''))).toThrow(
      'Plant has no description',
    )
  })
})

describe('readmeSection', () => {
  const readme = [
    '## Garden',
    'See [beds](#beds), [the tokens](docs/tokens.md#radius) and [text](url).',
    '### Beds',
    '```sh',
    '# no heading',
    '```',
    '## Shed',
    'Tools',
  ].join('\n')

  it('takes a section with its parts, and links that work anywhere', () => {
    expect(readmeSection(readme, 'Garden')).toBe(
      [
        '## Garden',
        'See beds, [the tokens](https://github.com/fx/ui/blob/main/docs/tokens.md#radius) and [text](url).',
        '### Beds',
        '```sh',
        '# no heading',
        '```',
      ].join('\n'),
    )
    expect(readmeSection(readme, 'Beds')).toMatch(/^## Beds\n```sh\n# no heading\n```$/)
  })

  it('fails when the section is missing', () => {
    expect(() => readmeSection(readme, 'Pond')).toThrow('README.md has no section "Pond"')
  })
})
