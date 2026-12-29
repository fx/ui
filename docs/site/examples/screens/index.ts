export const screenPages = [
  {
    path: '/examples/plant-directory/',
    title: 'Plant directory',
    description: 'Filter a directory, open a variety and return to the same results',
    accessibility:
      'After each in-screen navigation the new page gains focus. The list keeps its current query and filters.',
    guide: '/manual/patterns/',
  },
  {
    path: '/examples/volunteer-board/',
    title: 'Volunteer board',
    description: 'Find a weekend shift and move it through its stages',
    accessibility:
      'Use the shift actions menu to move a card with the keyboard. The search and day filters cover all lanes.',
    guide: '/patterns/board/',
  },
  {
    path: '/examples/seed-inventory/',
    title: 'Seed inventory',
    description: 'Add seed packets in a dialog and see them in a sortable table',
    accessibility:
      'The dialog labels its fields and reports duplicate names at the field. The trigger regains focus when the dialog closes.',
    guide: '/patterns/form-dialog/',
  },
  {
    path: '/examples/water-dashboard/',
    title: 'Rain tank dashboard',
    description: 'Compare water collected and used with a chart and sortable readings',
    accessibility:
      'The table provides the precise numbers from the chart. The caption gives an overall summary.',
    guide: '/manual/charts/',
  },
  {
    path: '/examples/garden-discussion/',
    title: 'Garden discussion',
    description: 'Read activity, expand replies and post a comment',
    accessibility: 'The composer has a visible label and keeps focus after posting.',
    guide: '/patterns/timeline/',
  },
] as const
