import type { Meta, StoryObj } from '@storybook/react-vite'
import { Alert, AlertDescription } from './alert'
import { TextLink } from './text-link'

const meta = {
  title: 'Foundation/TextLink',
  component: TextLink,
  args: { href: '#fern', children: 'Fern' },
} satisfies Meta<typeof TextLink>

export default meta
type Story = StoryObj<typeof TextLink>

export const Default: Story = {}

export const InText: Story = {
  render: () => (
    <div className="flex max-w-sm flex-col gap-4 text-sm">
      <p>
        The <TextLink href="#fern">fern</TextLink> stands beside the{' '}
        <TextLink href="#rose">climbing rose that has covered most of the wall</TextLink> and needs
        little light.
      </p>
      <p className="text-muted-foreground">
        Planted in the <TextLink href="#north">North bed</TextLink>
      </p>
      <Alert variant="warning">
        <AlertDescription>
          <p>
            Frost tonight. See <TextLink href="#frost">what to cover</TextLink>.
          </p>
        </AlertDescription>
      </Alert>
    </div>
  ),
}

export const WithRender: Story = {
  args: { render: <a href="#basil">Basil</a> },
}
