import type { Locator } from '@playwright/test'
import { contrastRatio, hexLuminance } from '../../src/tokens/__tests__/contrast'

/** The contrast of each text in `scope`, list markers included, with all fills behind it. */
export async function textContrasts(scope: Locator): Promise<{ text: string; ratio: number }[]> {
  const samples = await scope.evaluate((root) => {
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    if (!context) throw new Error('No canvas')
    const paint = (color: string) => {
      context.fillStyle = color
      context.fillRect(0, 0, 1, 1)
      const [red = 0, green = 0, blue = 0] = context.getImageData(0, 0, 1, 1).data
      return `#${[red, green, blue].map((byte) => byte.toString(16).padStart(2, '0')).join('')}`
    }
    const paintFills = (element: Element): string => {
      if (element.parentElement) paintFills(element.parentElement)
      else paint('white')
      return paint(getComputedStyle(element).backgroundColor)
    }
    const sample = (element: Element, pseudo?: string) => ({
      text: `${element.localName}${pseudo ?? ''}: ${element.textContent}`,
      fill: paintFills(element),
      color: paint(getComputedStyle(element, pseudo).color),
    })
    return [...root.querySelectorAll('*')].flatMap((element) => [
      ...([...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE)
        ? [sample(element)]
        : []),
      ...(element.localName === 'li' ? [sample(element, '::marker')] : []),
    ])
  })
  return samples.map(({ text, fill, color }) => ({
    text,
    ratio: contrastRatio(hexLuminance(color), hexLuminance(fill)),
  }))
}

/** The contrast of one painted property of an element, such as its edge, with all fills behind it. */
export async function paintContrast(
  element: Locator,
  property:
    | 'color'
    | 'fill'
    | 'stroke'
    | 'background-color'
    | 'border-left-color'
    | 'border-bottom-color',
  pseudo?: string,
): Promise<number> {
  const [color, behind] = await element.evaluate(
    (node, [name, pseudo]) => {
      const context = document
        .createElement('canvas')
        .getContext('2d', { willReadFrequently: true })
      if (!context) throw new Error('No canvas')
      const paint = (value: string) => {
        context.fillStyle = value
        context.fillRect(0, 0, 1, 1)
      }
      const read = () =>
        `#${[...context.getImageData(0, 0, 1, 1).data.slice(0, 3)]
          .map((byte) => byte.toString(16).padStart(2, '0'))
          .join('')}`
      const around: Element[] = []
      const first = name === 'background-color' ? node.parentElement : node
      for (let next = first; next; next = next.parentElement) around.unshift(next)
      paint('white')
      for (const one of around) paint(getComputedStyle(one).backgroundColor)
      const below = read()
      paint(getComputedStyle(node, pseudo).getPropertyValue(name as string))
      return [read(), below] as const
    },
    [property, pseudo] as const,
  )
  return contrastRatio(hexLuminance(color), hexLuminance(behind))
}
