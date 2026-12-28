// Tables, disclosure, prose and charts, to look at in each theme and mode.
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Board,
  Button,
  Card,
  CardContent,
  Checkbox,
  ClampedContent,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  CommandBlock,
  Comment,
  CommentAuthor,
  CommentBody,
  CommentHeader,
  CommentMeta,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TextBlock,
  TextLink,
  Toggle,
} from '@fx/ui'
import {
  Area,
  Bar,
  BarChart,
  ChartContainer,
  ChartLegend,
  ChartTooltip,
  ComposedChart,
  LabelList,
  Line,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from '@fx/ui/charts'
import { Markdown } from '@fx/ui/markdown'
import { createElement as h } from 'react'
import { createRoot } from 'react-dom/client'

const icon = h('svg', { viewBox: '0 0 1 1', className: 'size-4', stroke: 'currentColor' })

const row = (name, props) =>
  h(
    TableRow,
    { id: name, ...props },
    h(TableCell, null, h(Checkbox, { 'aria-label': `Choose ${name}`, defaultChecked: true })),
    h(TableCell, null, h(TextLink, { href: '#plant' }, name)),
    h(TableCell, { className: 'text-muted-foreground' }, 'North bed'),
    h(TableCell, null, h(Badge, { variant: 'warning' }, 'Dry')),
    h(TableCell, null, h(Button, { variant: 'ghost', size: 'icon-xs', 'aria-label': name }, icon)),
  )

const selection = h(
  Table,
  { 'aria-label': 'Selection' },
  h(TableHeader, null, h(TableRow, null, h(TableHead, { colSpan: 5 }, 'Plants'))),
  h(
    TableBody,
    null,
    row('plain'),
    row('state', { 'data-state': 'selected' }),
    row('aria', { 'aria-selected': true }),
    row('current', { 'aria-current': 'page' }),
    row('not-current', { 'aria-current': false }),
    row('own', { 'data-state': 'selected', className: 'own-row' }),
  ),
)

const compact = h(
  Table,
  { 'aria-label': 'Compact' },
  h(
    TableBody,
    null,
    h(
      TableRow,
      null,
      h(
        TableCell,
        { className: 'whitespace-normal' },
        h(
          Collapsible,
          null,
          h(CollapsibleTrigger, { render: h(Button, { variant: 'ghost', size: 'xs' }) }, 'Fern'),
          h(CollapsibleContent, null, h('p', null, 'Water it every other day. '.repeat(8))),
        ),
      ),
    ),
    h(TableRow, { id: 'next' }, h(TableCell, null, 'Moss')),
  ),
)

const text = `# Fern

Keep it **moist**, see [the list](#list), run \`make rain\`.

- [x] Move it
- Repot it
  1. Take a pot

| Month | Water |
| --- | --: |
| July | 400 ml |

> It grew from a cutting.
>
> - Quoted

\`\`\`
garden list
\`\`\`

---
`

const surfaces = {
  page: 'bg-background text-foreground',
  card: 'bg-card text-card-foreground',
  inset: 'bg-inset text-inset-foreground',
  popover: 'bg-popover text-popover-foreground',
}

const chart = h(
  ChartContainer,
  {
    id: 'chart',
    className: 'h-64 w-96',
    config: {
      north: { label: 'North', color: 'var(--chart-1)' },
      south: { label: 'South', color: 'var(--chart-2)' },
      east: { label: 'East', color: 'var(--chart-3)' },
      west: { label: 'West', color: 'var(--chart-4)' },
      shed: { label: 'Shed', color: 'var(--chart-5)' },
      own: { label: 'Own', color: 'rgb(200, 0, 100)' },
    },
  },
  h(
    BarChart,
    { data: [{ month: 'July', north: 4, south: 5, east: 6, west: 7, shed: 8, own: 9 }] },
    h(XAxis, { dataKey: 'month' }),
    h(YAxis),
    h(ChartTooltip, { defaultIndex: 0 }),
    h(ChartLegend),
    ['north', 'south', 'east', 'west', 'shed', 'own'].map((key) =>
      h(Bar, { key, dataKey: key, fill: `var(--color-${key})`, isAnimationActive: false }),
    ),
  ),
)

// Series and a text in the very colours that Recharts gives its own parts.
const same = h(
  ChartContainer,
  { id: 'same', className: 'h-64 w-96', config: {} },
  h(
    ComposedChart,
    {
      data: [
        { month: 'July', fill: 1, line: 4, white: 6, dots: 8 },
        { month: 'August', fill: 2, line: 5, white: 7, dots: 9 },
      ],
    },
    h(XAxis, { dataKey: 'month' }),
    h(YAxis),
    h(ChartTooltip, { defaultIndex: 0 }),
    h(Area, { dataKey: 'fill', fill: '#fff', stroke: '#666', dot: true, isAnimationActive: false }),
    h(Line, { dataKey: 'line', stroke: '#666', isAnimationActive: false }),
    h(Line, { dataKey: 'white', stroke: '#fff', isAnimationActive: false }),
    h(Line, {
      dataKey: 'dots',
      stroke: '#ccc',
      dot: { fill: '#666', stroke: '#666' },
      isAnimationActive: false,
    }),
    h('text', { id: 'dark-text', x: 90, y: 20, fill: '#666' }, 'Frost'),
    h('text', { id: 'grey-text', x: 190, y: 20, fill: '#808080' }, 'Rain'),
  ),
)

const variants = ['success', 'warning', 'info', 'destructive']
const statuses = h(
  'div',
  { id: 'statuses' },
  variants.map((variant) =>
    h(
      'div',
      { key: variant, 'data-status': variant },
      h(Badge, { variant }, variant),
      h(Alert, { variant }, h(AlertTitle, null, variant), h(AlertDescription, null, 'Look at it')),
    ),
  ),
)
const beds = [
  { bed: 'North', plants: 4, dry: 2 },
  { bed: 'South', plants: 6, dry: 3 },
  { bed: 'Shed', plants: 5, dry: 1 },
]
const drawing = (id, content) =>
  h(
    ChartContainer,
    { id, className: 'h-64 w-96', config: { plants: { color: 'var(--chart-1)' } } },
    content,
  )
const still = { isAnimationActive: false }

const more = [
  drawing(
    'radar',
    h(
      RadarChart,
      { data: beds },
      h(PolarGrid),
      h(PolarAngleAxis, { dataKey: 'bed' }),
      h(PolarRadiusAxis),
      h(Radar, { dataKey: 'plants', fill: 'var(--color-plants)', fillOpacity: 0.2, ...still }),
    ),
  ),
  drawing(
    'own-radar',
    h(
      RadarChart,
      { data: beds },
      h(PolarAngleAxis, { dataKey: 'bed', stroke: 'rgb(200, 0, 100)' }),
      h(Radar, { dataKey: 'plants', ...still }),
    ),
  ),
  drawing(
    'radial',
    h(
      RadialBarChart,
      { data: beds, innerRadius: 20, outerRadius: 110 },
      h(RadialBar, { dataKey: 'plants', background: true, ...still }),
      h(RadialBar, { dataKey: 'dry', background: { fill: 'rgb(200, 0, 100)' }, ...still }),
    ),
  ),
  drawing(
    'pie',
    h(
      PieChart,
      null,
      h(Pie, { data: beds, dataKey: 'plants', outerRadius: 60, label: true, ...still }),
    ),
  ),
  drawing(
    'own-pie',
    h(
      PieChart,
      null,
      h(Pie, {
        data: beds,
        dataKey: 'plants',
        outerRadius: 60,
        label: { fill: 'rgb(200, 0, 100)' },
        ...still,
      }),
    ),
  ),
  drawing(
    'labels',
    h(
      BarChart,
      { data: beds },
      h(
        Bar,
        { dataKey: 'plants', fill: 'var(--color-plants)', background: true, ...still },
        h(LabelList, { position: 'inside' }),
        h(LabelList, { position: 'top', className: 'own-label' }),
        h(LabelList, { position: 'insideBottom', fill: 'rgb(200, 0, 100)' }),
      ),
      h(ChartTooltip, { defaultIndex: 0, cursor: { fill: 'rgb(200, 0, 100)' } }),
    ),
  ),
  drawing(
    'texts',
    h(
      BarChart,
      { data: beds },
      h(XAxis, { dataKey: 'bed', height: 50, label: 'Beds' }),
      h(ReferenceLine, { y: 3, label: 'Enough' }),
      h(Bar, { dataKey: 'plants', label: true, ...still }),
      h(
        Bar,
        { dataKey: 'dry', fill: 'var(--color-plants)', ...still },
        h(LabelList, { position: 'top', className: 'own-fill' }),
      ),
    ),
  ),
  // The ways in which a page gives a text its colour.
  drawing(
    'own-texts',
    h(
      BarChart,
      { data: beds },
      [
        { tick: { className: 'by-fill', fill: 'rgb(200, 0, 100)' } },
        { tick: { className: 'by-style', style: { fill: 'rgb(200, 0, 100)' } } },
        {
          tick: {
            className: 'by-property',
            style: { '--axis-fill': 'rgb(102, 102, 102)', fill: 'rgb(200, 0, 100)' },
          },
        },
        { tick: { className: 'by-stroke' }, stroke: 'rgb(200, 0, 100)' },
        { tick: { className: 'by-rule' } },
        { tick: { className: 'by-class fill-primary!' } },
        { tick: false, label: { className: 'by-label', value: 'Beds', fill: 'rgb(200, 0, 100)' } },
      ].map((props, index) => h(XAxis, { key: index, xAxisId: index, dataKey: 'bed', ...props })),
      h(Bar, { dataKey: 'plants', xAxisId: 0, ...still }),
    ),
  ),
]

const board = (id, last, props) =>
  h(Board, {
    id,
    label: id,
    items: [
      { id: 1, name: 'Fern', bed: 'north' },
      { id: 2, name: 'Moss', bed: 'north' },
      { id: 3, name: 'Basil', bed: 'south' },
    ],
    fields: [
      { id: 'name', label: 'Name' },
      {
        id: 'bed',
        label: 'Bed',
        options: [
          { value: 'north', label: 'North' },
          { value: 'south', label: 'South' },
          { value: 'shed', label: last },
        ],
      },
    ],
    laneField: 'bed',
    ...props,
  })
const wide = 'Behind the shed, between the compost and the rain barrel'
const boards = [
  board('lanes', wide, { fixedOrder: true, onMove: async () => {} }),
  h(Card, { key: 'card' }, h(CardContent, null, board('nested-lanes', 'Shed'))),
  board('pending-lanes', 'Shed', { items: [], loading: true }),
]

const triggers = h(
  'div',
  { id: 'triggers' },
  h(Collapsible, null, h(CollapsibleTrigger, null, 'Plain trigger')),
  h(Collapsible, null, h(CollapsibleTrigger, { className: 'own-low' }, 'Low trigger')),
  h(Collapsible, null, h(CollapsibleTrigger, { className: 'own-tall' }, 'Tall trigger')),
  h(
    Collapsible,
    null,
    h(
      CollapsibleTrigger,
      { nativeButton: false, render: h('a', { href: '#fern' }) },
      'Link trigger',
    ),
  ),
  h(Collapsible, null, h(CollapsibleTrigger, null, icon, 'With icon')),
  h(Collapsible, null, h(CollapsibleTrigger, { indicator: true }, icon, 'Both icons')),
  h(Collapsible, null, h(CollapsibleTrigger, { indicator: false }, 'No indicator')),
)

const comment = h(
  Comment,
  { id: 'comment', accent: 3 },
  h(CommentHeader, null, h(CommentAuthor, { name: 'Ada' }), h(CommentMeta, null, '2d ago')),
  h(CommentBody, null, 'The lower leaves turn yellow.'),
)

const page = h(
  'main',
  { className: 'flex flex-col gap-6 p-6' },
  selection,
  compact,
  chart,
  same,
  statuses,
  ...more.map((chart) => h('div', { key: chart.props.id }, chart)),
  ...boards.map((content, index) => h('div', { key: `board-${index}` }, content)),
  triggers,
  comment,
  h(CommandBlock, { id: 'command', label: 'Quick Start', commands: ['make all'] }),
  h(TextBlock, { id: 'log', label: 'Log', text: 'watered' }),
  h(
    ClampedContent,
    { id: 'clamped', maxHeight: '4rem' },
    h('p', null, 'Water it every other day. '.repeat(60)),
  ),
  ...Object.entries(surfaces).map(([id, className]) =>
    h('section', { key: id, id, className: `p-4 ${className}` }, h(Markdown, { size: 'sm' }, text)),
  ),
  // As an earlier view in a lane, and in muted text.
  h(
    'section',
    { id: 'outdated', className: 'dimmed' },
    h(
      'div',
      { className: 'bg-inset text-inset-foreground p-4' },
      h(Markdown, { size: 'sm' }, text),
    ),
  ),
  h(
    'section',
    { id: 'muted', className: 'text-muted-foreground' },
    h(Markdown, { size: 'sm' }, text),
  ),
  // A pressed toggle has the bar of everything that is selected.
  h(
    Toggle,
    { id: 'bar', defaultPressed: true, nativeButton: false, render: h('div'), className: 'p-4' },
    h(Markdown, { size: 'sm', className: 'w-full' }, text),
  ),
)

createRoot(document.getElementById('root')).render(page)
