import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '@/components/ui/button'
import { EmptyState } from './empty-state'

const meta: Meta<typeof EmptyState> = {
  title: 'Patterns/EmptyState',
  component: EmptyState,
}

export default meta
type Story = StoryObj<typeof EmptyState>

export const Default: Story = { args: { title: 'No plants yet' } }

export const WithAction: Story = {
  args: {
    title: 'No plants yet',
    description: 'Plants that you add to the garden show up here.',
    children: <Button size="sm">New plant</Button>,
  },
}
