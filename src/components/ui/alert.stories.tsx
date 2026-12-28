import type { Meta, StoryObj } from '@storybook/react-vite'
import { CircleAlert } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from './alert'

const meta = {
  title: 'Container/Alert',
  component: Alert,
  args: {
    variant: 'default',
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'destructive', 'success', 'warning', 'info'],
    },
  },
} satisfies Meta<typeof Alert>

export default meta
type Story = StoryObj<typeof Alert>

export const Default: Story = {
  args: {
    children: (
      <>
        <AlertTitle>Heads up!</AlertTitle>
        <AlertDescription>This is an alert message.</AlertDescription>
      </>
    ),
  },
}

const variants = ['default', 'destructive', 'success', 'warning', 'info'] as const

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-col gap-4 w-full max-w-lg">
      {variants.map((variant) => (
        <Alert key={variant} variant={variant}>
          <AlertTitle className="capitalize">{variant}</AlertTitle>
          <AlertDescription>This is a {variant} alert message.</AlertDescription>
        </Alert>
      ))}
    </div>
  ),
}

export const WithIconAndLongText: Story = {
  render: () => (
    <div className="flex w-full max-w-sm flex-col gap-4">
      {variants.map((variant) => (
        <Alert key={variant} variant={variant}>
          <CircleAlert />
          <AlertTitle>A title that is longer than the line it starts on, in {variant}</AlertTitle>
          <AlertDescription>
            <p>Water the ferns before noon. The roses can wait until the evening.</p>
          </AlertDescription>
        </Alert>
      ))}
      <Alert variant="destructive">
        <CircleAlert />
        <AlertDescription>Only a description.</AlertDescription>
      </Alert>
    </div>
  ),
}
