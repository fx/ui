export const initialPages = [
  {
    path: '/components/button/',
    title: 'Button',
    description: 'Perform an action or submit a form',
    group: 'Components',
    module: 'button',
    source: './examples/button.tsx',
    exampleTitle: 'Follow an update',
    props: [
      ['variant', 'Choose the emphasis appropriate for the action.'],
      ['size', 'Match the control to the surrounding layout.'],
      ['disabled', 'Prevent activation while an action is unavailable.'],
      ['render', 'Replace the underlying element while keeping the button behaviour.'],
    ],
    accessibility:
      'Use a clear action label. For an icon-only action, supply an accessible name. A toggle keeps a stable label and exposes its state through aria-pressed.',
    guide: '/manual/composition/',
  },
  {
    path: '/components/dialog/',
    title: 'Dialog',
    description: 'Keep focus on a short task or decision',
    group: 'Components',
    module: 'dialog',
    source: './examples/dialog.tsx',
    exampleTitle: 'Read a short note',
    props: [
      ['open / defaultOpen', 'Control visibility or set the initial state.'],
      ['onOpenChange', 'Respond to opening or dismissal.'],
      ['render', 'Use a Button as the trigger or close control.'],
    ],
    accessibility:
      'Give every dialog a visible DialogTitle. Use DialogDescription for short supporting text. Try opening with Enter, moving with Tab and closing with Escape to return focus to the trigger.',
    guide: '/manual/component-recipes/#confirmations-and-sheets',
  },
  {
    path: '/components/charts/',
    title: 'Charts',
    description: 'Make data readable with themed Recharts series',
    group: 'Components',
    module: 'chart',
    source: './examples/charts.tsx',
    exampleTitle: 'Compare monthly rainfall',
    props: [
      ['config', 'Give each series a label and a theme colour.'],
      ['dataKey', 'Match the data property to its configuration key.'],
      ['className', 'Give ChartContainer a usable height and width.'],
    ],
    accessibility:
      'Use the Recharts accessibility layer for keyboard inspection, and supply a text summary of the trend or a data table so the values are available without the chart.',
    guide: '/manual/charts/',
  },
  {
    path: '/patterns/resource-list/',
    title: 'ResourceList',
    description: 'Show a searchable, filterable collection',
    group: 'Patterns',
    module: 'resource-list',
    source: './examples/resource-list.tsx',
    exampleTitle: 'Find a plant by name or location',
    props: [
      ['label', 'Name the collection in the controls and feedback.'],
      ['items', 'Supply the records the list should display.'],
      ['fields', 'Describe each column and which fields offer filters.'],
      [
        'view / onViewChange',
        'Control the query, filters and sort order from the surrounding application.',
      ],
    ],
    accessibility:
      'Use meaningful field names and identify the collection with label. The controls adapt to a narrow viewport, and the table keeps its horizontal scrolling.',
    guide: '/manual/patterns/',
  },
] as const
