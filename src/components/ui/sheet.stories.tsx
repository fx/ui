import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from './button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from './sheet'

const meta = {
  parameters: {
    docs: {
      description: { component: 'Popup transitions respect the reduced motion preference.' },
    },
  },
  title: 'Overlay/Sheet',
  component: SheetContent,
  argTypes: {
    side: {
      control: 'select',
      options: ['top', 'right', 'bottom', 'left'],
    },
  },
} satisfies Meta<typeof SheetContent>

export default meta
type Story = StoryObj<typeof SheetContent>

export const Default: Story = {
  args: {
    side: 'right',
  },
  render: ({ side }) => (
    <Sheet>
      <SheetTrigger render={<Button variant="outline" />}>Open Sheet</SheetTrigger>
      <SheetContent side={side}>
        <SheetHeader>
          <SheetTitle>Sheet Title</SheetTitle>
          <SheetDescription>This is a sheet description.</SheetDescription>
        </SheetHeader>
      </SheetContent>
    </Sheet>
  ),
}

export const FlushBottom: Story = {
  args: { side: 'bottom' },
  render: () => (
    <Sheet>
      <SheetTrigger render={<Button variant="outline" />}>Open sheet</SheetTrigger>
      <SheetContent side="bottom" flush showCloseButton={false}>
        <SheetHeader className="p-4">
          <SheetTitle>Details</SheetTitle>
          <SheetDescription>Scrollable content</SheetDescription>
        </SheetHeader>
        <div className="p-4">Content</div>
      </SheetContent>
    </Sheet>
  ),
}

export const TallContent: Story = {
  parameters: {
    docs: {
      description: {
        story: 'The content scrolls and the close button stays in place.',
      },
    },
  },
  args: { side: 'right' },
  render: ({ side }) => (
    <Sheet>
      <SheetTrigger render={<Button variant="outline" />}>Open tall sheet</SheetTrigger>
      <SheetContent side={side}>
        <SheetHeader>
          <SheetTitle>Tall content</SheetTitle>
          <SheetDescription>Scroll to the end of the sheet.</SheetDescription>
        </SheetHeader>
        {Array.from({ length: 30 }, (_, index) => `Item ${index + 1}`).map((item) => (
          <p key={item}>{item}</p>
        ))}
        <SheetFooter className="mt-auto">
          <SheetClose render={<Button variant="outline" />}>Done</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
}

const openSheet: NonNullable<Story['render']> = ({ side }) => (
  <Sheet defaultOpen>
    <SheetTrigger render={<Button variant="outline" />}>Open Sheet</SheetTrigger>
    <SheetContent side={side}>
      <SheetHeader>
        <SheetTitle>Fern</SheetTitle>
        <SheetDescription>In the north bed since March</SheetDescription>
      </SheetHeader>
      <p>Water it twice a week.</p>
      <SheetFooter className="mt-auto">
        <SheetClose render={<Button variant="outline" />}>Done</SheetClose>
      </SheetFooter>
    </SheetContent>
  </Sheet>
)

export const OpenRight: Story = { args: { side: 'right' }, render: openSheet }

export const OpenBottom: Story = { args: { side: 'bottom' }, render: openSheet }
