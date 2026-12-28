import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from './button'
import { Card, CardContent, CardHeader, CardTitle } from './card'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './dialog'
import { Input } from './input'

const meta: Meta<typeof Dialog> = {
  parameters: {
    docs: {
      description: { component: 'Popup transitions respect the reduced motion preference.' },
    },
  },
  title: 'Overlay/Dialog',
  component: Dialog,
}

export default meta
type Story = StoryObj<typeof Dialog>

export const Default: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button />}>Open Dialog</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Dialog Title</DialogTitle>
          <DialogDescription>This is a dialog description.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Close</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
}

export const LongContent: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The dialog stays inside the viewport. Its content scrolls beneath the close button and takes the initial focus.',
      },
    },
  },
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button />}>Open Dialog</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Terms of use</DialogTitle>
          <DialogDescription>Read to the end before you accept.</DialogDescription>
        </DialogHeader>
        <ol className="list-decimal space-y-3 pl-6">
          {Array.from({ length: 40 }, (_, index) => `Clause ${index + 1}`).map((clause) => (
            <li key={clause}>{clause} describes one more condition in a full sentence of text.</li>
          ))}
        </ol>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Accept</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
}

export const FooterWithCloseButton: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button />}>Open Dialog</DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Dialog Title</DialogTitle>
          <DialogDescription>Close button is rendered via the footer instead.</DialogDescription>
        </DialogHeader>
        <DialogFooter showCloseButton>
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
}

export const OpenWithField: Story = {
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button />}>Open Dialog</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename the plant</DialogTitle>
          <DialogDescription>The old name stays in its notes.</DialogDescription>
        </DialogHeader>
        <Input aria-label="Name" defaultValue="Fern" />
        <Input aria-label="Bed" defaultValue="Moon" aria-invalid />
        <Input aria-label="Shed" defaultValue="Old shed" disabled />
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <Button>Rename</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
}

/** The title does not fit on the frame, so it is above the content. */
export const OpenWithLongTitle: Story = {
  render: () => (
    <Dialog defaultOpen>
      <DialogTrigger render={<Button />}>Open Dialog</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Move every plant that cannot stand the frost from the garden into the greenhouse?
          </DialogTitle>
        </DialogHeader>
        <Card>
          <CardHeader>
            <CardTitle>Plants</CardTitle>
          </CardHeader>
          <CardContent>Lemon tree, oleander and fig</CardContent>
        </Card>
      </DialogContent>
    </Dialog>
  ),
}
