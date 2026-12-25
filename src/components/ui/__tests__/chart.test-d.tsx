import { assertType, describe, it } from 'vitest'
import { ChartLegendContent, ChartTooltipContent } from '@/charts'

describe('chart content props', () => {
  it('accepts a class name', () => {
    assertType(<ChartTooltipContent className="custom" />)
    assertType(<ChartLegendContent className="custom" />)
  })
  it('rejects the other props of an element', () => {
    // @ts-expect-error the content sets no id
    assertType(<ChartTooltipContent id="tooltip" />)
    // @ts-expect-error the content does not listen for clicks
    assertType(<ChartTooltipContent onClick={() => {}} />)
    // @ts-expect-error the content takes no style
    assertType(<ChartTooltipContent style={{ color: 'red' }} />)
    // @ts-expect-error the content sets no id
    assertType(<ChartLegendContent id="legend" />)
    // @ts-expect-error the content does not listen for clicks
    assertType(<ChartLegendContent onClick={() => {}} />)
    // @ts-expect-error the content takes no style
    assertType(<ChartLegendContent style={{ color: 'red' }} />)
  })
})
