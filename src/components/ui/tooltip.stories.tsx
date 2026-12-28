import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from './button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip'

const meta: Meta<typeof Tooltip> = {
  parameters: {
    docs: {
      description: { component: 'Popup transitions respect the reduced motion preference.' },
    },
  },
  title: 'Overlay/Tooltip',
  component: Tooltip,
}

export default meta
type Story = StoryObj<typeof Tooltip>

export const Default: Story = {
  render: () => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger render={<Button variant="outline" />}>Hover me</TooltipTrigger>
        <TooltipContent>Tooltip content</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  ),
}

export const Delayed: Story = {
  render: () => (
    <TooltipProvider>
      <Tooltip delayDuration={800}>
        <TooltipTrigger render={<Button variant="outline" />}>
          Hover for a delayed tooltip
        </TooltipTrigger>
        <TooltipContent>Appears after 800 ms</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  ),
}

/** Both wait for the delay of the provider. Right after one of them, the other opens at once. */
export const ProviderDelay: Story = {
  render: () => (
    <TooltipProvider delay={500}>
      <div className="flex gap-2">
        {['Water', 'Prune'].map((name) => (
          <Tooltip key={name}>
            <TooltipTrigger render={<Button variant="outline" />}>{name}</TooltipTrigger>
            <TooltipContent>Once a week</TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  ),
}

/** A short hint, and one that wraps. */
export const Open: Story = {
  render: () => (
    <div className="flex justify-around pt-24">
      {['Once a week', 'Once a week in winter, and every second day while it is warm outside'].map(
        (hint) => (
          <Tooltip key={hint} open>
            <TooltipTrigger render={<Button variant="outline" />}>Water</TooltipTrigger>
            <TooltipContent>{hint}</TooltipContent>
          </Tooltip>
        ),
      )}
    </div>
  ),
}
