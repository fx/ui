import type { Meta, StoryObj } from '@storybook/react-vite'
import * as React from 'react'
import { Button } from './button'
import { ConfirmDialog } from './confirm-dialog'

const meta: Meta<typeof ConfirmDialog> = {
  title: 'Overlay/ConfirmDialog',
  component: ConfirmDialog,
}
export default meta
type Story = StoryObj<typeof ConfirmDialog>

export const Default: Story = {
  args: { open: false, onOpenChange: () => {}, title: 'Continue?', onConfirm: () => {} },
  render: (args) => {
    const [open, setOpen] = React.useState(false)
    return (
      <>
        <Button onClick={() => setOpen(true)}>Open confirmation</Button>
        <ConfirmDialog
          {...args}
          open={open}
          onOpenChange={setOpen}
          description="Please confirm this action."
          onConfirm={() => setOpen(false)}
        />
      </>
    )
  },
}
export const Pending: Story = {
  args: {
    open: true,
    onOpenChange: () => {},
    title: 'Saving',
    description: 'Please wait.',
    onConfirm: () => {},
    pending: true,
  },
}
export const WithError: Story = {
  args: {
    open: true,
    onOpenChange: () => {},
    title: 'Continue?',
    onConfirm: () => {},
    variant: 'destructive',
    error: 'The action could not be completed.',
  },
}

export const LongContent: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The dialog stays inside the viewport. The content scrolls, and the actions and the close button stay in place.',
      },
    },
  },
  args: {
    open: true,
    onOpenChange: () => {},
    title: 'Remove 40 plants from the greenhouse?',
    description: 'Their notes and photos are removed too.',
    onConfirm: () => {},
    confirmLabel: 'Remove',
    variant: 'destructive',
    showCloseButton: true,
    error: 'The last attempt failed.',
    children: (
      <ul className="list-disc space-y-1 pl-6 text-sm">
        {Array.from({ length: 40 }, (_, index) => `Plant ${index + 1}`).map((plant) => (
          <li key={plant}>{plant}</li>
        ))}
      </ul>
    ),
  },
}

export const Destructive: Story = {
  args: {
    open: true,
    onOpenChange: () => {},
    title: 'Remove the fern?',
    description: 'Its notes and photos are removed too.',
    onConfirm: () => {},
    confirmLabel: 'Remove',
    variant: 'destructive',
    showCloseButton: true,
  },
}
