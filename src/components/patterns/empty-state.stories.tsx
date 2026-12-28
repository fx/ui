import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from './empty-state'
import { PageSection } from './page'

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

/** Under the title of a section, and in a card. */
export const InPlace: Story = {
  render: () => (
    <div className="grid gap-6 sm:grid-cols-2">
      <PageSection title="Plants">
        <EmptyState title="No plants yet" description="Plants that you add show up here.">
          <Button size="sm">New plant</Button>
        </EmptyState>
      </PageSection>
      <Card>
        <CardHeader>
          <CardTitle>Seeds</CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState title="No seeds left" />
        </CardContent>
      </Card>
    </div>
  ),
}
