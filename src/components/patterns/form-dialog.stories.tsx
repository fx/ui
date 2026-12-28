import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { FormDialog, type FormDialogProps } from './form-dialog'
import type { FormField } from './form-fields'

type Args = FormDialogProps<readonly FormField[]>

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time))

const short: FormField[] = [
  { name: 'name', label: 'Name', required: true },
  { name: 'height', label: 'Height (cm)', type: 'number', min: 0 },
]

const meta: Meta<Args> = {
  title: 'Patterns/FormDialog',
  component: FormDialog,
  args: {
    title: 'New plant',
    fields: short,
    trigger: <Button>New plant</Button>,
    onSubmit: () => {},
  },
}

export default meta
type Story = StoryObj<Args>

export const Default: Story = {}

export const AllFields: Story = {
  args: {
    description: 'The name and the water are needed.',
    fields: [
      { name: 'name', label: 'Name', required: true, placeholder: 'Fern' },
      { name: 'mail', label: 'Mail of the gardener', type: 'email' },
      { name: 'planted', label: 'Planted', type: 'date' },
      { name: 'watered', label: 'Watered', type: 'datetime' },
      {
        name: 'height',
        label: 'Height (cm)',
        type: 'number',
        min: 0,
        step: 'any',
        description: 'Without the pot',
      },
      {
        name: 'light',
        label: 'Light',
        type: 'select',
        options: [
          { value: 'low', label: 'Shade' },
          { value: 'medium', label: 'Half sun' },
          { value: 'high', label: 'Full sun' },
        ],
      },
      {
        name: 'tags',
        label: 'Tags',
        type: 'multiselect',
        placeholder: 'Add a tag',
        options: [
          { value: 'pot', label: 'In a pot' },
          { value: 'winter', label: 'Winter hardy' },
          { value: 'new', label: 'New this year' },
        ],
      },
      {
        name: 'water',
        label: 'Water',
        type: 'custom',
        required: true,
        render: ({ id, value, onValueChange, disabled, invalid, ...control }) => (
          <ToggleGroup
            variant="outline"
            disabled={disabled}
            value={typeof value === 'string' ? [value] : []}
            onValueChange={([next]) => onValueChange(next)}
            aria-labelledby={control['aria-labelledby']}
            aria-invalid={invalid}
            // A group cannot be marked as required, so its description says it.
            aria-describedby={`${control['aria-describedby'] ?? ''} ${id}-required`}
          >
            <span id={`${id}-required`} hidden>
              Required
            </span>
            <ToggleGroupItem id={id} value="little">
              Little
            </ToggleGroupItem>
            <ToggleGroupItem value="much">Much</ToggleGroupItem>
          </ToggleGroup>
        ),
      },
      { name: 'notes', label: 'Notes', type: 'textarea', rows: 3 },
      {
        name: 'edible',
        label: 'Edible',
        type: 'checkbox',
        description: 'Shown in the kitchen list',
      },
      { name: 'bed', label: 'Bed', disabled: true },
    ],
    defaultValues: { light: 'medium', tags: ['pot'], water: 'little', bed: 'North' },
  },
}

/** The required name is checked first. After that, this garden refuses every plant. */
export const FieldErrors: Story = {
  args: {
    defaultValues: { height: 300 },
    onSubmit: ({ name }) => ({
      name: `There is already a plant called ${name}`,
      height: 'Too tall for the shed',
    }),
  },
}

/** Pick a bed and save: the error stays at the lower edge while you go through the beds. */
export const ErrorBelowTallField: Story = {
  args: {
    fields: [
      { name: 'name', label: 'Name', required: true },
      {
        name: 'bed',
        label: 'Bed',
        type: 'custom',
        required: true,
        render: ({ id, value, onValueChange, disabled, invalid, ...control }) => (
          <ToggleGroup
            variant="outline"
            orientation="vertical"
            disabled={disabled}
            value={typeof value === 'string' ? [value] : []}
            onValueChange={([next]) => onValueChange(next)}
            aria-labelledby={control['aria-labelledby']}
            aria-describedby={control['aria-describedby']}
            aria-invalid={invalid}
          >
            {Array.from({ length: 24 }, (_, index) => `Bed ${index + 1}`).map((bed, index) => (
              <ToggleGroupItem key={bed} value={bed} {...(index === 0 && { id })}>
                {bed}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        ),
      },
    ],
    defaultValues: { name: 'Fern' },
    onSubmit: ({ bed }) => ({ bed: `${bed} is full` }),
  },
}

/** Save, and use what stands beside the errors: a button that adds the missing bed, and a link. */
export const ErrorAction: Story = {
  render: function Render(args) {
    const [beds, setBeds] = useState<string[]>([])
    return (
      <FormDialog
        {...args}
        fields={[
          {
            name: 'bed',
            label: 'Bed',
            type: 'select',
            required: true,
            options: beds.map((bed) => ({ value: bed, label: bed })),
            errorAction: ({ onValueChange }) => (
              <FormDialog
                title="New bed"
                submitLabel="Add"
                trigger={
                  <Button variant="outline" size="xs">
                    New bed
                  </Button>
                }
                fields={[{ name: 'name', label: 'Name', required: true }]}
                onSubmit={({ name }) => {
                  setBeds([...beds, name])
                  onValueChange(name)
                }}
              />
            ),
          },
          {
            name: 'name',
            label: 'Name',
            errorAction: ({ value, onValueChange }) => (
              <>
                <Button variant="outline" size="xs" onClick={() => onValueChange(`${value} 2`)}>
                  Take the next free name
                </Button>
                <a
                  className="text-xs underline"
                  href={`https://en.wikipedia.org/wiki/${encodeURIComponent(String(value))}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Look up {String(value)} on Wikipedia
                </a>
              </>
            ),
          },
        ]}
      />
    )
  },
  args: {
    defaultValues: { name: 'Fern' },
    onSubmit: ({ name }) =>
      name === 'Fern' ? { name: 'There is already a plant called Fern' } : undefined,
  },
}

/** Type only the day of a date and save: the message of the browser appears at the field. */
export const HalfTypedDates: Story = {
  args: {
    fields: [
      { name: 'watered', label: 'Watered', type: 'datetime' },
      {
        name: 'potted',
        label: 'Potted',
        type: 'custom',
        description: 'With a control of your own',
        render: ({ value, onValueChange, invalid, ...control }) => (
          <Input
            {...control}
            type="datetime-local"
            className="scheme-light dark:scheme-dark"
            value={typeof value === 'string' ? value : ''}
            onValueChange={(next) => onValueChange(next)}
            aria-invalid={invalid}
          />
        ),
      },
    ],
  },
}

/** Type something and press Escape. Without a change, the dialog closes at once. */
export const ConfirmDiscard: Story = {
  args: {
    confirmDiscard: true,
    fields: [...short, { name: 'notes', label: 'Notes', type: 'textarea', rows: 6 }],
    defaultValues: { name: 'Fern' },
  },
}

export const Failure: Story = {
  args: {
    defaultValues: { name: 'Fern' },
    onSubmit: async () => {
      await wait(500)
      throw new Error('The garden did not answer. Try again later.')
    },
  },
}

/** The dialog stays open and locked until the garden answers. */
export const Pending: Story = {
  args: { defaultValues: { name: 'Fern' }, onSubmit: () => wait(5000).then(() => {}) },
}

/** Every state of a field at once: with an error of the last try, required and disabled. */
export const Open: Story = {
  render: function Render(args) {
    const [open, setOpen] = useState(true)
    return <FormDialog {...args} open={open} onOpenChange={setOpen} />
  },
  args: {
    description: 'Save, to see what is wrong with it.',
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'height', label: 'Height (cm)', type: 'number', description: 'Without the pot' },
      {
        name: 'edible',
        label: 'Edible',
        type: 'checkbox',
        description: 'Shown in the kitchen list',
      },
      { name: 'bed', label: 'Bed', disabled: true },
    ],
    defaultValues: { name: 'Fern', height: 300, bed: 'North' },
    onSubmit: () => ({ height: 'Too tall for the shed', other: 'The garden is closed today.' }),
  },
}
