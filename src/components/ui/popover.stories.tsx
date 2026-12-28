import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from './button'
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from './popover'
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip'

const meta: Meta<typeof Popover> = {
  parameters: {
    docs: {
      description: { component: 'Popup transitions respect the reduced motion preference.' },
    },
  },
  title: 'Overlay/Popover',
  component: Popover,
}

export default meta
type Story = StoryObj<typeof Popover>

export const Default: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>Open Popover</PopoverTrigger>
      <PopoverContent>
        <p className="text-ui">This is the popover content.</p>
      </PopoverContent>
    </Popover>
  ),
}

/** The popover stays usable around the open tooltip. */
export const WithTooltip: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>Plant care</PopoverTrigger>
      <PopoverContent className="flex gap-2">
        <Tooltip>
          <TooltipTrigger render={<Button variant="outline" />}>Mist</TooltipTrigger>
          <TooltipContent>Once a day</TooltipContent>
        </Tooltip>
        <Button variant="outline">Feed</Button>
      </PopoverContent>
    </Popover>
  ),
}

/** The popover opens at the whole row, not at the button in it. */
export const WithAnchor: Story = {
  render: () => (
    <Popover>
      <PopoverAnchor className="flex w-96 items-center justify-between border p-2 text-ui">
        Fern
        <PopoverTrigger render={<Button variant="outline" />}>Edit</PopoverTrigger>
      </PopoverAnchor>
      <PopoverContent>
        <p className="text-ui">Below the middle of the row.</p>
      </PopoverContent>
    </Popover>
  ),
}

/** A popover stands apart from its trigger, and points at it. */
export const Open: Story = {
  render: () => (
    <div className="flex justify-center">
      <Popover defaultOpen>
        <PopoverTrigger render={<Button variant="outline" />}>Plant care</PopoverTrigger>
        <PopoverContent>
          <PopoverHeader>
            <PopoverTitle>Water the fern</PopoverTitle>
            <PopoverDescription>Twice a week, and more often in summer.</PopoverDescription>
          </PopoverHeader>
          <Button size="sm" className="mt-3">
            Done for today
          </Button>
        </PopoverContent>
      </Popover>
    </div>
  ),
}

export const OpenAbove: Story = {
  render: () => (
    <div className="flex h-screen items-end justify-center">
      <Popover defaultOpen>
        <PopoverTrigger render={<Button variant="outline" />}>Plant care</PopoverTrigger>
        <PopoverContent>There is no room below.</PopoverContent>
      </Popover>
    </div>
  ),
}
