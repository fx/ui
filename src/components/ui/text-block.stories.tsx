import type { Meta, StoryObj } from '@storybook/react-vite'
import { Card, CardContent, CardHeader, CardTitle } from './card'
import { TextBlock } from './text-block'

const plant = {
  name: 'Fern',
  bed: 'North',
  watered: ['2026-03-14', '2026-03-17'],
  light: { hours: 4, direct: false },
}
const log = Array.from(
  { length: 40 },
  (_, index) => `Day ${index + 1}: watered the fern in the north bed`,
).join('\n')

const meta = {
  title: 'Complex/TextBlock',
  component: TextBlock,
  args: { text: JSON.stringify(plant, null, 2), label: 'Plant' },
} satisfies Meta<typeof TextBlock>
export default meta
type Story = StoryObj<typeof TextBlock>
export const Default: Story = {}

export const MaximumHeight: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Set `maxHeight` with `style` or a class. The text scrolls. With room for the label and the button, both stay in view.',
      },
    },
  },
  args: { text: log, label: 'Log', style: { maxHeight: '20rem' } },
}

export const WithoutLabel: Story = { args: { label: '' } }

export const LongLines: Story = {
  parameters: {
    docs: {
      description: { story: 'Long lines scroll. The button stays beside the text.' },
    },
  },
  args: { text: JSON.stringify({ plants: [plant, plant] }), label: 'Plants' },
  decorators: [
    (Story) => (
      <div className="max-w-xs">
        <Story />
      </div>
    ),
  ],
}

/** On a card, with a label and without one. */
export const OnCard: Story = {
  render: (args) => (
    <Card>
      <CardHeader>
        <CardTitle>North bed</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        <TextBlock {...args} />
        <TextBlock text="Watered on Monday" label="" />
      </CardContent>
    </Card>
  ),
}
