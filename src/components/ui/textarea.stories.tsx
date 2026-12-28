import type { Meta, StoryObj } from '@storybook/react-vite'
import { Textarea } from './textarea'

const meta = {
  title: 'Foundation/Textarea',
  component: Textarea,
  args: {
    placeholder: 'Type your message...',
    disabled: false,
  },
  argTypes: {
    placeholder: { control: 'text' },
    disabled: { control: 'boolean' },
    rows: { control: 'number' },
  },
} satisfies Meta<typeof Textarea>

export default meta
type Story = StoryObj<typeof Textarea>

export const Default: Story = {}

export const States: Story = {
  render: () => (
    <div className="flex max-w-sm flex-col gap-3">
      <Textarea aria-label="Notes" defaultValue={'Keep the soil moist.\nNo direct sun.'} />
      <Textarea aria-label="Disabled" disabled defaultValue="Keep the soil moist." />
      <Textarea aria-label="Invalid" aria-invalid defaultValue="?" />
      <Textarea aria-label="One line" className="min-h-0" rows={1} defaultValue="One line" />
    </div>
  ),
}
