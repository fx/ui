// @vitest-environment node
import { join } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { describeUtilities, markdownSection } from '../generate-llms'
import { renderReference } from '../llms-reference'

const src = join(import.meta.dirname, '../../src')

/** Describes a module that is not on disk, as if an entry exported these names from it. */
function describeModule(names: string, source: string) {
  const files = new Map([
    [join(src, 'example-entry.ts'), `export { ${names} } from './example'`],
    [join(src, 'example.tsx'), source],
  ])
  return renderReference(
    [['example', 'src/example-entry.ts']],
    (path) => files.get(path) ?? ts.sys.readFile(path),
  )
}

const render = (names: string, source: string) => describeModule(names, source).text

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

  it.each([
    'title',
    'dangerouslySetInnerHTML',
    'aria-label',
  ])('names the omitted prop %s', (name) => {
    const omitted = plant.replace("'title'", `'hidden' | '${name}'`)
    expect(render('Plant', omitted)).toContain(`without \`hidden\`, \`${name}\`, \`ref\`.`)
    const declared = omitted.replace('  name: string', `  name: string\n  '${name}'?: string`)
    expect(render('Plant', declared)).toContain('without `hidden`, `ref`.')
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

  it('names the props that choose a variant', () => {
    const { variantProps } = describeModule('Plant', plant)
    expect([...variantProps]).toEqual([['Plant', ['size', 'tall']]])
  })

  it('shows the type of the props that a component takes from another package', () => {
    const text = render(
      'PlantTooltip, type PlantTooltipProps',
      `import { Tooltip, type TooltipProps } from 'recharts'
      export interface PlantTooltipProps extends TooltipProps<number, string> {}
      /** A hint. */
      export function PlantTooltip(props: PlantTooltipProps) {
        return <Tooltip {...props} />
      }`,
    )
    expect(text).toContain(
      'Extends `Tooltip` of recharts, with the props of `TooltipProps<number, string>`.',
    )
  })

  it.each(['Plant', 'PlantLeaf'])('fails when %s has no description', (name) => {
    const source = `${plant}
      /** A leaf. */
      export function PlantLeaf() {
        return <i />
      }`
    const undescribed = source.replace(name === 'Plant' ? '/** A plant. */' : '/** A leaf. */', '')
    expect(() => render('Plant, PlantLeaf', source)).not.toThrow()
    expect(() => render('Plant, PlantLeaf', undescribed)).toThrow(`${name} has no description`)
  })
})

describe('describeUtilities', () => {
  it('takes the first sentence of the comment above a class', () => {
    const css = `
      /* Something else. */
      .leaf {}
      /*
       * Draws 1.5 leaves,
       * in green. Uses a mask.
       */
      @utility bg-leaf { color: green; }
      /* A stem. */
      @utility stem-* {}`
    expect(describeUtilities(css)).toEqual([
      '- `bg-leaf` Draws 1.5 leaves, in green.',
      '- `stem-*` A stem.',
    ])
  })

  it('fails when a class has no comment', () => {
    expect(() => describeUtilities('/* A leaf. */ .leaf {} @utility bg-leaf {}')).toThrow(
      'bg-leaf has no description',
    )
  })
})

describe('markdownSection', () => {
  const readme = [
    '## Garden',
    'See [beds](#beds), [the tokens](../tokens.md#radius) and `[text](url)`.',
    '### Beds',
    '```sh',
    '# no heading',
    '```',
    '## Shed',
    'Tools',
  ].join('\n')

  it('takes a section with its parts, and links that work anywhere', () => {
    expect(markdownSection(readme, 'Garden', 'docs/manual/garden.md')).toBe(
      [
        '## Garden',
        'See beds, [the tokens](https://github.com/fx/ui/blob/main/docs/tokens.md#radius) and `[text](url)`.',
        '### Beds',
        '```sh',
        '# no heading',
        '```',
      ].join('\n'),
    )
    expect(markdownSection(readme, 'Beds', 'docs/manual/garden.md')).toMatch(
      /^## Beds\n```sh\n# no heading\n```$/,
    )
  })

  it('rewrites links from their text alone, and none in code', () => {
    const section = (text: string) =>
      markdownSection(`## Garden\n${text}`, 'Garden', 'README.md').slice(10)
    const missing = 'https://github.com/fx/ui/blob/main/docs/missing.md'
    expect(section('[a](docs/missing.md)')).toBe(`[a](${missing})`)
    expect(section('[a](./docs/missing.md#b)')).toBe(`[a](${missing}#b)`)
    expect(section('[`a`](#b) and [c](mailto:d@example.com)')).toBe(
      '`a` and [c](mailto:d@example.com)',
    )
    for (const code of ['`[a](b.md)`', '``` [a](b.md) ```', '```md\n[a](b.md)\n```'])
      expect(section(code)).toBe(code)
  })

  it('resolves links from the directory of the file', () => {
    expect(markdownSection('# Pond\n[a](b.md) [c](../d.ts)', 'Pond', 'docs/pond.md')).toBe(
      '## Pond\n[a](https://github.com/fx/ui/blob/main/docs/b.md) [c](https://github.com/fx/ui/blob/main/d.ts)',
    )
  })

  it('fails when the section is missing', () => {
    expect(() => markdownSection(readme, 'Pond', 'docs/manual/garden.md')).toThrow(
      'docs/manual/garden.md has no section "Pond"',
    )
  })
})
