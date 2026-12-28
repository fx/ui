import type { Meta, StoryObj } from '@storybook/react-vite'
import { Fragment } from 'react'
import { Switch } from './switch'

const meta = {
  title: 'Form/Switch',
  component: Switch,
  args: {
    'aria-label': 'Toggle setting',
    disabled: false,
  },
  argTypes: {
    checked: { control: 'boolean' },
    defaultChecked: { control: 'boolean' },
    disabled: { control: 'boolean' },
    size: {
      control: 'select',
      options: ['default', 'sm'],
    },
  },
} satisfies Meta<typeof Switch>

export default meta
type Story = StoryObj<typeof Switch>

export const Default: Story = {}

const sizes = ['default', 'sm'] as const

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {sizes.map((size) => (
        <div key={size} className="flex flex-col gap-2">
          <span className="text-ui-sm font-medium text-muted-foreground capitalize">{size}</span>
          <div className="flex items-center gap-4">
            <Switch size={size} aria-label={`${size} unchecked`} />
            <Switch size={size} defaultChecked aria-label={`${size} checked`} />
            <Switch size={size} disabled aria-label={`${size} disabled`} />
            <Switch size={size} disabled defaultChecked aria-label={`${size} disabled checked`} />
          </div>
        </div>
      ))}
    </div>
  ),
}

/** Square blocks in one theme, soft corners and an accent in the other: on the page, a card and the bars. */
export const Surfaces: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-2">
      {['', 'bg-card', 'bar-highlight', 'bar-selected'].map((surface) => (
        <div key={surface} className={`flex items-center gap-3 p-2 ${surface}`}>
          {sizes.map((size) => (
            <Fragment key={size}>
              <Switch size={size} aria-label={`${surface} ${size} off`} />
              <Switch size={size} defaultChecked aria-label={`${surface} ${size} on`} />
            </Fragment>
          ))}
          {surface || 'page'}
        </div>
      ))}
    </div>
  ),
}

function focusFirst({ canvasElement }: { canvasElement: HTMLElement }) {
  canvasElement.querySelector<HTMLElement>('[data-slot=switch]')?.focus()
}

/** The outline of the keyboard focus, a little outside the edge. */
export const Focused: Story = { play: focusFirst }

/** The red edge of a value that is not accepted, off and on, also with the outline of the focus. */
export const Invalid: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <Switch aria-invalid aria-label="Focused" />
      <Switch aria-invalid aria-label="Off" />
      <Switch aria-invalid defaultChecked aria-label="On" />
      <Switch aria-invalid size="sm" defaultChecked aria-label="Small" />
    </div>
  ),
  play: focusFirst,
}
