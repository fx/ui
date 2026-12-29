const guide = '/manual/patterns/'

export const patternPages = [
  {
    path: '/patterns/board/',
    title: 'Board',
    description: 'Move work between stages on a garden jobs board',
    module: 'board',
    props: [
      ['laneField', 'Use a field with one option for each lane.'],
      ['cardFields', 'List the fields that belong on each card.'],
      [
        'onMove',
        'Persist the new lane and the insertion point. Return a promise to report failure.',
      ],
    ],
    accessibility: 'Cards can move through their actions menu as well as by dragging.',
    guide,
  },
  {
    path: '/patterns/detail-view/',
    title: 'DetailView',
    description: 'Show one garden plot and its loading, missing and error states',
    module: 'detail-view',
    props: [
      ['item', 'Supply the record to display, or null while it is unavailable.'],
      ['fields', 'Describe the properties beside the detail content.'],
      ['loading / error / onRetry', 'Pass the current request state and a recovery action.'],
    ],
    accessibility:
      'Keep the page heading visible while the detail loads. A retry button should describe the action.',
    guide,
  },
  {
    path: '/patterns/empty-state/',
    title: 'EmptyState',
    description: 'Give an empty saved list a useful first action',
    module: 'empty-state',
    props: [
      ['title', 'Say what is missing.'],
      ['description', 'Explain what the reader can do next.'],
      ['children', 'Provide a relevant action where one exists.'],
    ],
    accessibility: 'Use a descriptive action, such as Save lemon thyme.',
    guide,
  },
  {
    path: '/patterns/form-dialog/',
    title: 'FormDialog',
    description: 'Edit a variety and guard against discarding changes',
    module: 'form-dialog',
    props: [
      ['fields / defaultValues', 'Define the form and its starting values.'],
      ['onSubmit', 'Save the values, return errors by field name, or throw a general error.'],
      ['confirmDiscard', 'Ask before closing when editing changed values.'],
    ],
    accessibility: 'Label all fields and give the dialog a title that names the task.',
    guide,
  },
  {
    path: '/patterns/load-error/',
    title: 'LoadError',
    description: 'Retry a failed forecast request',
    module: 'load-error',
    props: [
      ['error', 'Send a recovery-oriented message for the failed part.'],
      ['onRetry', 'Supply a way to start the request again.'],
    ],
    accessibility: 'Explain which part failed and preserve unrelated content.',
    guide,
  },
  {
    path: '/patterns/page/',
    title: 'Page and PageSection',
    description: 'Frame a work plan with a title, action and named sections',
    module: 'page',
    props: [
      ['title / description', 'Name the page or section and explain its purpose.'],
      ['actions', 'Place relevant controls next to the title.'],
      ['render', 'Replace the Page landmark when embedding it in an existing main region.'],
    ],
    accessibility:
      'Use one main landmark around the active content. Give sections meaningful titles.',
    guide,
  },
  {
    path: '/patterns/resource-filters/',
    title: 'ResourceFilters',
    description: 'Filter seed cards without a table',
    module: 'resource-filters',
    props: [
      ['items / fields', 'Pass all records and the fields that offer filters.'],
      ['view / onViewChange', 'Store the controlled search query and filters.'],
    ],
    accessibility: 'Name the collection and show a useful message when no results match.',
    guide,
  },
  {
    path: '/patterns/resource-tree/',
    title: 'ResourceTree',
    description: 'Expand gardens to see the plots in each one',
    module: 'resource-tree',
    props: [
      ['items / itemChildren', 'Provide root records and return children for each branch.'],
      ['defaultOpen / open', 'Choose expanded items initially or control the state.'],
    ],
    accessibility: 'Give the outer list a name and keep expand controls keyboard reachable.',
    guide,
  },
  {
    path: '/patterns/timeline/',
    title: 'Timeline',
    description: 'Read greenhouse activity and a discussion together',
    module: 'timeline',
    props: [
      ['entries', 'Use comments for discussion and events for activity.'],
      ['foldEntries / foldReplies', 'Keep the start and end visible in long discussions.'],
      ['children', 'Add a composer below the discussion.'],
    ],
    accessibility: 'Name the timeline so readers can identify its list.',
    guide,
  },
] as const
