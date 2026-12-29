export const formPages = [
  {
    path: '/components/checkbox/',
    title: 'Checkbox',
    description: 'Select individual items or a whole checklist',
    module: 'checkbox',
    props: [
      ['checked / onCheckedChange', 'Control whether the item is selected.'],
      ['indeterminate', 'Show a mixed state when some items are selected.'],
      ['disabled', 'Prevent selection while keeping the item visible.'],
    ],
    accessibility:
      'Associate each checkbox with a visible label. Space toggles the focused checkbox, including a mixed parent.',
    guide: '/manual/composition/',
  },
  {
    path: '/components/combobox/',
    title: 'Combobox',
    description: 'Find a trail by typing part of its name',
    module: 'combobox',
    props: [
      ['items', 'Supply the options for filtering.'],
      ['value / onValueChange', 'Read and update the selected option.'],
      ['ComboboxEmpty', 'Explain why the list has no matching choices.'],
    ],
    accessibility:
      'Give the input a visible label. Use arrow keys to move through suggestions and Enter to choose one.',
    guide: '/manual/component-recipes/#combobox',
  },
  {
    path: '/components/confirm-dialog/',
    title: 'ConfirmDialog',
    description: 'Confirm an archive action and recover from a failed attempt',
    module: 'confirm-dialog',
    props: [
      ['open / onOpenChange', 'Control when the confirmation is shown.'],
      ['onConfirm', 'Start the action and close the dialog when it succeeds.'],
      ['pending / error', 'Prevent repeated actions while saving and show an error on failure.'],
      ['finalFocus', 'Return focus to the button that opened the confirmation.'],
    ],
    accessibility:
      'Use specific action labels and describe the consequence. Keep the dialog open long enough for the user to read and retry a failure.',
    guide: '/manual/component-recipes/#confirmations-and-sheets',
  },
  {
    path: '/components/date-range-fields/',
    title: 'DateRangeFields',
    description: 'Choose check-in and check-out dates with range validation',
    module: 'date-range-fields',
    props: [
      ['value / onChange', 'Store the two ISO date strings. An empty string means no date.'],
      ['legend / fromLabel / toLabel', 'Name the group and each of its fields.'],
      ['error', 'Pass a message when the range fails your validation.'],
    ],
    accessibility:
      'Use a specific legend and distinct field labels. The component associates the error with both inputs.',
    guide: '/manual/component-recipes/#date-ranges',
  },
  {
    path: '/components/dropdown-menu/',
    title: 'DropdownMenu',
    description: 'Collect reading queue actions and preferences in one menu',
    module: 'dropdown-menu',
    props: [
      ['DropdownMenuTrigger render', 'Use a styled Button as the menu trigger.'],
      ['DropdownMenuItem onClick / disabled', 'Run an action or show that it is unavailable.'],
      [
        'DropdownMenuCheckboxItem checked / onCheckedChange',
        'Keep a menu preference in application state.',
      ],
    ],
    accessibility:
      'Name the trigger for the actions it contains. Arrow keys move between menu items and Escape closes the menu.',
    guide: '/manual/composition/',
  },
  {
    path: '/components/input/',
    title: 'Input',
    description: 'Edit and validate a short notebook name',
    module: 'input',
    props: [
      ['value / onValueChange', 'Keep the current text in application state.'],
      ['required', 'Use browser validation for a missing value.'],
      [
        'aria-invalid / aria-describedby',
        'Identify invalid text and associate the instructions with the field.',
      ],
    ],
    accessibility:
      'Keep the visible label when a field has a value. Link help and error text with aria-describedby.',
    guide: '/manual/getting-started/',
  },
  {
    path: '/components/label/',
    title: 'Label',
    description: 'Associate visible names with related delivery fields',
    module: 'label',
    props: [['htmlFor', 'Match the unique id on the associated control.']],
    accessibility:
      'Clicking the label activates or focuses the associated control. Keep each label specific to one field.',
    guide: '/manual/getting-started/',
  },
  {
    path: '/components/popover/',
    title: 'Popover',
    description: 'Show pickup details beside the button that reveals them',
    module: 'popover',
    props: [
      ['PopoverTrigger render', 'Use a Button for the trigger.'],
      ['PopoverTitle / PopoverDescription', 'Give the popup a name and a short explanation.'],
      ['PopoverAnchor', 'Position the popup against a different element when needed.'],
    ],
    accessibility: 'Use a descriptive trigger and a title for the popup. Escape dismisses it.',
    guide: '/manual/composition/',
  },
  {
    path: '/components/progress/',
    title: 'Progress',
    description: 'Show the share of photos uploaded, from zero to complete',
    module: 'progress',
    props: [
      ['value', 'Provide a percentage from 0 to 100.'],
      ['aria-labelledby', 'Reference a visible name for the progress bar.'],
    ],
    accessibility:
      'Give the bar a name and include visible status text. Announce completion when it matters to the next action.',
    guide: '/manual/getting-started/',
  },
  {
    path: '/components/select/',
    title: 'Select',
    description: 'Choose one available delivery window from a short list',
    module: 'select',
    props: [
      ['items', 'Supply values and labels for the selection.'],
      ['SelectValue placeholder', 'Prompt the user before a choice has been made.'],
      ['SelectItem disabled', 'Keep unavailable choices visible while preventing selection.'],
    ],
    accessibility:
      'Associate a visible label with the trigger. The trigger stays labeled after a value replaces the placeholder.',
    guide: '/manual/composition/',
  },
  {
    path: '/components/sheet/',
    title: 'Sheet',
    description: 'Open a checklist in a panel at the edge of the screen',
    module: 'sheet',
    props: [
      ['SheetContent side', 'Choose which edge the panel opens from.'],
      ['SheetTitle / SheetDescription', 'Identify the panel and explain how its controls work.'],
      ['SheetClose render', 'Add a labeled action that dismisses the sheet.'],
    ],
    accessibility:
      'Provide a title and a clear way to dismiss the sheet. Closing returns focus to the trigger.',
    guide: '/manual/component-recipes/#confirmations-and-sheets',
  },
  {
    path: '/components/slider/',
    title: 'Slider',
    description: 'Set the minimum and maximum price per night',
    module: 'slider',
    props: [
      ['value / onValueChange', 'Use an array for a range with one thumb per value.'],
      ['min / max / step', 'Set the limits and increment.'],
      [
        'getAriaLabel / getAriaValueText',
        'Name each thumb and describe the value in meaningful units.',
      ],
    ],
    accessibility:
      'Give each thumb a distinct name. A user should be able to adjust either end of the range with arrow keys.',
    guide: '/manual/getting-started/',
  },
  {
    path: '/components/switch/',
    title: 'Switch',
    description: 'Turn a recurring email digest on or off',
    module: 'switch',
    props: [
      ['checked / onCheckedChange', 'Update a boolean setting immediately.'],
      ['disabled', 'Prevent changes when the setting is unavailable.'],
    ],
    accessibility:
      'Keep the label stable as the switch changes state. Describe what the setting does next to the switch.',
    guide: '/manual/getting-started/',
  },
  {
    path: '/components/textarea/',
    title: 'Textarea',
    description: 'Write a short arrival note and keep it within a length limit',
    module: 'textarea',
    props: [
      ['rows', 'Set the initial number of visible lines.'],
      ['value / onChange', 'Read the current text from the change event.'],
      ['maxLength', 'Limit the amount of text the field accepts.'],
    ],
    accessibility:
      'Provide a visible label and associate the character-count text with the textarea.',
    guide: '/manual/getting-started/',
  },
  {
    path: '/components/toast/',
    title: 'Toast',
    description: 'Acknowledge a bookmark and let the user undo it',
    module: 'toast',
    props: [
      ['Toaster', 'Mount one instance to display notifications.'],
      [
        'toast({ title, description, action })',
        'Summarize the result and optionally provide an action.',
      ],
      [
        'timeout / priority',
        'Set how long a toast remains visible and how urgently it is announced.',
      ],
    ],
    accessibility:
      'Reserve high-priority announcements for urgent information. Keep a persistent way to reverse a change if the toast expires.',
    guide: '/manual/component-recipes/#toasts',
  },
  {
    path: '/components/toggle/',
    title: 'Toggle',
    description: 'Turn a saved-only filter on or off with a pressed button',
    module: 'toggle',
    props: [
      ['pressed / onPressedChange', 'Control whether the filter is active.'],
      ['variant', 'Choose the appearance of the toggle.'],
    ],
    accessibility:
      'Keep the button label stable so the pressed state tells the user whether the filter is active.',
    guide: '/manual/component-recipes/#toggle-groups',
  },
  {
    path: '/components/toggle-group/',
    title: 'ToggleGroup',
    description: 'Filter trails by any combination of selected features',
    module: 'toggle-group',
    props: [
      ['multiple', 'Allow several items to be pressed together.'],
      ['value / onValueChange', 'Read and update the array of pressed item values.'],
      ['ToggleGroupItem value', 'Identify one filter in the array.'],
    ],
    accessibility:
      'Give the group an accessible name and use a short, stable label for each toggle.',
    guide: '/manual/component-recipes/#toggle-groups',
  },
  {
    path: '/components/tooltip/',
    title: 'Tooltip',
    description: 'Add short hints to icon-style calendar controls',
    module: 'tooltip',
    props: [
      ['TooltipProvider delay', 'Set a shared delay before hints open on hover.'],
      ['TooltipTrigger render', 'Attach a hint to a styled button.'],
      ['TooltipContent', 'Show a brief description of the control.'],
    ],
    accessibility:
      'Give each button its own accessible name. Use the tooltip for a brief hint that appears on hover or focus.',
    guide: '/manual/composition/',
  },
] as const
