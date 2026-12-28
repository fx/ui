import type { Meta, StoryObj } from '@storybook/react-vite'
import { Bold } from 'lucide-react'
import * as React from 'react'
import { Toggle } from './toggle'

const meta = {
  title: 'Form/Toggle',
  component: Toggle,
  args: {
    children: 'Toggle',
    variant: 'default',
    size: 'default',
    disabled: false,
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'outline'],
    },
    size: {
      control: 'select',
      options: ['default', 'sm', 'lg'],
    },
    disabled: { control: 'boolean' },
  },
} satisfies Meta<typeof Toggle>

export default meta
type Story = StoryObj<typeof Toggle>

export const Default: Story = {}

export const Controlled: Story = {
  render: (args) => {
    const [pressed, setPressed] = React.useState(true)
    return (
      <div className="flex items-center gap-2">
        <Toggle {...args} pressed={pressed} onPressedChange={setPressed}>
          Mute
        </Toggle>
        <span className="text-sm">{pressed ? 'Sound is off' : 'Sound is on'}</span>
      </div>
    )
  },
}

/** `className` can be a function of the state. */
export const ClassNameByState: Story = {
  args: {
    children: 'Favourite',
    className: (state) => (state.pressed ? 'font-bold underline' : 'text-muted-foreground'),
  },
}

const variants = ['default', 'outline'] as const
const sizes = ['default', 'sm', 'lg'] as const

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {variants.map((variant) => (
        <div key={variant} className="flex flex-col gap-2">
          <span className="text-xs font-medium text-muted-foreground capitalize">{variant}</span>
          <div className="flex flex-wrap items-center gap-2">
            {sizes.map((size) => (
              <Toggle key={`${variant}-${size}`} variant={variant} size={size}>
                {size}
              </Toggle>
            ))}
            <Toggle variant={variant} defaultPressed>
              pressed
            </Toggle>
            <Toggle variant={variant} disabled>
              disabled
            </Toggle>
            <Toggle variant={variant} disabled defaultPressed>
              disabled pressed
            </Toggle>
            <Toggle variant={variant} defaultPressed aria-label="Bold">
              <Bold />
            </Toggle>
          </div>
        </div>
      ))}
    </div>
  ),
}

export const LongLabel: Story = {
  args: {
    variant: 'outline',
    defaultPressed: true,
    className: 'w-48',
    children: 'Show the plants that nobody has watered this week',
  },
}
