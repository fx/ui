import type { Meta, StoryObj } from '@storybook/react-vite'
import { ToggleGroup, ToggleGroupItem } from './toggle-group'

const meta: Meta<typeof ToggleGroup> = {
  title: 'Form/ToggleGroup',
  component: ToggleGroup,
}

export default meta
type Story = StoryObj<typeof ToggleGroup>

const items = (
  <>
    <ToggleGroupItem value="left">Left</ToggleGroupItem>
    <ToggleGroupItem value="centre">Centre</ToggleGroupItem>
    <ToggleGroupItem value="right">Right</ToggleGroupItem>
  </>
)

export const Default: Story = {
  parameters: {
    docs: { description: { story: 'One tab stop. The arrow keys move between the items.' } },
  },
  args: { 'aria-label': 'Alignment', defaultValue: ['centre'], children: items },
}

export const Multiple: Story = {
  args: {
    'aria-label': 'Columns',
    multiple: true,
    defaultValue: ['left', 'right'],
    variant: 'outline',
    children: items,
  },
}

export const Vertical: Story = {
  args: { 'aria-label': 'Alignment', orientation: 'vertical', children: items },
}

/** The `className` of an item can be a function of its state. */
export const ClassNameByState: Story = {
  args: {
    'aria-label': 'Alignment',
    defaultValue: ['left'],
    children: ['Left', 'Centre', 'Right'].map((name) => (
      <ToggleGroupItem
        key={name}
        value={name.toLowerCase()}
        className={(state) => (state.pressed ? 'font-bold underline' : 'text-muted-foreground')}
      >
        {name}
      </ToggleGroupItem>
    )),
  },
}

export const SizesAndDisabled: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {(['sm', 'default', 'lg'] as const).map((size) => (
        <ToggleGroup
          key={size}
          aria-label={`Alignment, ${size}`}
          size={size}
          variant="outline"
          defaultValue={['left']}
        >
          {items}
        </ToggleGroup>
      ))}
      <ToggleGroup aria-label="Alignment, disabled" disabled defaultValue={['left']}>
        {items}
      </ToggleGroup>
    </div>
  ),
}
