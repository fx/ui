import * as React from 'react'
import type * as recharts from 'recharts'
import {
  Legend,
  type LegendProps,
  LabelList as RechartsLabelList,
  ResponsiveContainer,
  Tooltip,
  type TooltipProps,
} from 'recharts'
import { cn } from '@/lib/utils'

// Chart config type
export interface ChartConfig {
  [key: string]: {
    label?: React.ReactNode
    icon?: React.ComponentType
    color?: string
  }
}

// Context for chart config (exported for testing)
const ChartContext = React.createContext<ChartConfig | null>(null)

function useChartConfig() {
  const config = React.useContext(ChartContext)
  if (!config) {
    throw new Error('useChartConfig must be used within a ChartContainer')
  }
  return config
}

// The size until the container is measured. Recharts before 3.9 warns unless one side is positive,
// and draws only once both are, so this neither warns nor draws a chart of the wrong size.
const UNMEASURED = { width: 1, height: -1 }

// ChartContainer
interface ChartContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  config: ChartConfig
  children: React.ComponentProps<typeof ResponsiveContainer>['children']
}

/**
 * Goes around a Recharts chart. Its `config` has the labels for the tooltip and legend, and each
 * `color` in it becomes a CSS variable, `--color-<key>`. An axis, grid, label, dot, track, cursor or
 * pie edge whose colour is exactly the default of Recharts counts as one without a colour, and gets
 * that of the theme.
 */
function ChartContainer({ className, children, config, style, ...props }: ChartContainerProps) {
  const id = React.useId()
  const colorVars = Object.entries(config).reduce<Record<string, string>>((acc, [key, value]) => {
    if (value.color) {
      acc[`--color-${key}`] = value.color
    }
    return acc
  }, {})

  return (
    <ChartContext.Provider value={config}>
      <div
        data-slot="chart"
        data-chart={id}
        className={cn(
          'flex aspect-video justify-center text-ui-sm',
          // Only parts that Recharts itself colours, so that data keeps the colours of the page.
          '[&_.recharts-cartesian-axis-tick-value[fill="#666"]]:fill-muted-foreground',
          '[&_.recharts-polar-angle-axis-tick-value[fill="#808080"]]:fill-muted-foreground',
          '[&_.recharts-polar-radius-axis-tick-value[fill="#ccc"]]:fill-muted-foreground',
          '[&_.recharts-label[fill="#808080"]]:fill-muted-foreground',
          '[&_.recharts-pie-label-text[fill="#808080"]]:fill-muted-foreground',
          '[&_.recharts-cartesian-axis-line[stroke="#666"]]:stroke-input',
          '[&_.recharts-cartesian-axis-tick-line[stroke="#666"]]:stroke-input',
          '[&_.recharts-polar-radius-axis-line[stroke="#ccc"]]:stroke-input',
          // Recharts gives these no colour, so that they would not be drawn.
          '[&_.recharts-polar-angle-axis-line:not([stroke])]:stroke-input',
          '[&_.recharts-polar-angle-axis-tick-line:not([stroke])]:stroke-input',
          '[&_.recharts-line-dot[fill="#fff"]]:fill-background',
          '[&_.recharts-reference-dot-dot[fill="#fff"]]:fill-background',
          '[&_.recharts-cartesian-grid_line[stroke="#ccc"]]:stroke-border',
          '[&_.recharts-curve.recharts-tooltip-cursor[stroke="#ccc"]]:stroke-border',
          '[&_.recharts-active-dot_.recharts-dot[stroke="#fff"]]:stroke-transparent',
          '[&_.recharts-layer]:outline-none',
          '[&_.recharts-polar-grid_[stroke="#ccc"]]:stroke-border',
          '[&_.recharts-radial-bar-background-sector[fill="#eee"]]:fill-muted',
          '[&_.recharts-bar-background-rectangle[fill="#eee"]]:fill-muted',
          '[&_.recharts-rectangle.recharts-tooltip-cursor[fill="#ccc"]]:fill-muted',
          '[&_.recharts-reference-line_[stroke="#ccc"]]:stroke-border',
          '[&_.recharts-pie-sector_.recharts-sector[stroke="#fff"]]:stroke-transparent',
          '[&_.recharts-sector]:outline-none',
          '[&_.recharts-surface]:outline-ring [&_.recharts-surface]:focus-visible:outline-1 [&_.recharts-surface]:forced-colors:focus-visible:outline-3',
          className,
        )}
        style={{ ...colorVars, ...style }}
        {...props}
      >
        <ResponsiveContainer initialDimension={UNMEASURED}>{children}</ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  )
}

// LabelList
interface LabelListProps extends recharts.LabelListProps {}

/**
 * The Recharts `LabelList` with another default: without a `fill` the labels have the text colour of
 * the theme and an edge in the colour of the page, so that they are readable on a bar and beside it.
 * The `label` of a series takes the colour of the series instead, so give that one a `fill`.
 */
function LabelList({ className, ...props }: LabelListProps) {
  // Content of the page draws itself, and may use the colour of the series.
  if (props.fill !== undefined || props.content !== undefined)
    return <RechartsLabelList className={className} {...props} />
  const { style, ...rest } = props
  return (
    <RechartsLabelList
      fill="var(--foreground)"
      className={cn(
        'fill-foreground',
        rest.stroke === undefined &&
          'stroke-background [stroke-width:3px] [stroke-linejoin:round] [paint-order:stroke]',
        className,
      )}
      {...rest}
      // Recharts from 3.11 on writes the `fill` here too, where it would win over every class.
      style={{ fill: '', ...style }}
    />
  )
}

// ChartTooltip
interface ChartTooltipProps extends TooltipProps<string | number, string> {}

/**
 * The Recharts `Tooltip` with other defaults: `cursor` is `false`, and `content` is a
 * `ChartTooltipContent`.
 */
function ChartTooltip(props: ChartTooltipProps) {
  return <Tooltip cursor={false} content={<ChartTooltipContent />} {...props} />
}

// ChartTooltipContent
interface ChartTooltipPayload {
  name?: string
  value?: string | number
  dataKey?: string | number
  color?: string
  payload?: Record<string, unknown>
  fill?: string
}

// Takes no other props of an element: Recharts adds its own to the content, which are not for one.
interface ChartTooltipContentProps {
  /** Classes for the box around the content. */
  className?: string | undefined
  active?: boolean
  payload?: ChartTooltipPayload[]
  label?: string | number
  formatter?: (
    value: string | number | undefined,
    name: string | undefined,
    item: ChartTooltipPayload,
    index: number,
    payload: Record<string, unknown> | undefined,
  ) => React.ReactNode
  labelFormatter?: (
    label: string | number | undefined,
    payload: ChartTooltipPayload[],
  ) => React.ReactNode
  labelKey?: string
  nameKey?: string
  hideLabel?: boolean
  hideIndicator?: boolean
  indicator?: 'line' | 'dot' | 'dashed'
}

/**
 * The default `content` of `ChartTooltip`. Pass one yourself to set its props. It only works in
 * `ChartContainer`.
 */
function ChartTooltipContent({
  active,
  payload,
  className,
  label,
  labelKey,
  nameKey,
  hideLabel = false,
  hideIndicator = false,
  indicator = 'dot',
  formatter,
  labelFormatter,
}: ChartTooltipContentProps) {
  const config = useChartConfig()

  if (!active || !payload?.length) {
    return null
  }

  const tooltipLabel = labelKey ? (config[labelKey]?.label ?? labelKey) : label
  const displayLabel = labelFormatter ? labelFormatter(label, payload) : tooltipLabel

  return (
    <div
      data-slot="chart-tooltip-content"
      className={cn(
        'grid min-w-[8rem] items-start gap-1 rounded-lg border border-popover-border bg-popover px-2.5 py-1.5 text-ui-sm text-popover-foreground',
        className,
      )}
    >
      {!hideLabel && displayLabel != null && <div className="font-medium">{displayLabel}</div>}
      <div className="grid gap-0.5">
        {payload.map((item, index) => {
          const key = String(nameKey ? item.payload?.[nameKey] : item.name || item.dataKey)
          const itemConfig = config[key] || config[String(item.dataKey)]
          const indicatorColor = item.color || item.fill || 'currentColor'

          return (
            <div
              key={item.dataKey ?? item.name ?? index}
              className="flex w-full flex-wrap items-stretch gap-2 [&>svg]:size-2.5 [&>svg]:text-muted-foreground"
            >
              {formatter ? (
                formatter(item.value, item.name, item, index, item.payload)
              ) : (
                <>
                  {!hideIndicator && (
                    <div
                      className={cn(
                        'shrink-0 rounded-sm border-(--indicator-color) bg-(--indicator-color)',
                        {
                          'size-2.5 self-center': indicator === 'dot',
                          'w-1': indicator === 'line',
                          'w-0 border-[1.5px] border-dashed bg-transparent': indicator === 'dashed',
                        },
                      )}
                      style={{ '--indicator-color': indicatorColor } as React.CSSProperties}
                    />
                  )}
                  <div className="flex flex-1 justify-between gap-4">
                    <div className="grid gap-1.5">
                      <span className="text-muted-foreground">{itemConfig?.label || key}</span>
                    </div>
                    {item.value !== undefined && (
                      <span className="font-mono font-medium tabular-nums">
                        {item.value.toLocaleString()}
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ChartLegend
interface ChartLegendProps extends LegendProps {}

/** The Recharts `Legend` with another default: `content` is a `ChartLegendContent`. */
function ChartLegend(props: ChartLegendProps) {
  return <Legend content={<ChartLegendContent />} {...props} />
}

// ChartLegendContent
// Takes no other props of an element, like the content of the tooltip.
interface ChartLegendContentProps {
  /** Classes for the row of items. */
  className?: string | undefined
  payload?: Array<{
    value?: string
    type?: string
    id?: string
    dataKey?: string | number
    color?: string
  }>
  nameKey?: string
  hideIcon?: boolean
}

/**
 * The default `content` of `ChartLegend`. Pass one yourself to set its props. It only works in
 * `ChartContainer`.
 */
function ChartLegendContent({
  className,
  payload,
  nameKey,
  hideIcon = false,
}: ChartLegendContentProps) {
  const config = useChartConfig()

  if (!payload?.length) {
    return null
  }

  return (
    <div
      data-slot="chart-legend-content"
      className={cn('flex flex-wrap items-center justify-center gap-x-4 gap-y-1', className)}
    >
      {payload.map((item, index) => {
        const key = String(nameKey ? item.dataKey : item.value)
        const itemConfig = config[key]

        return (
          <div
            key={item.value ?? index}
            className="flex items-center gap-1.5 [&>svg]:size-3 [&>svg]:text-muted-foreground"
          >
            {itemConfig?.icon && !hideIcon ? (
              <itemConfig.icon />
            ) : (
              !hideIcon && (
                <div
                  className="size-2.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: item.color }}
                />
              )
            )}
            <span className="text-muted-foreground">{itemConfig?.label || key}</span>
          </div>
        )
      })}
    </div>
  )
}

export {
  LabelList,
  ChartContext,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
}
export type {
  LabelListProps,
  ChartContainerProps,
  ChartTooltipProps,
  ChartTooltipContentProps,
  ChartTooltipPayload,
  ChartLegendProps,
  ChartLegendContentProps,
}
