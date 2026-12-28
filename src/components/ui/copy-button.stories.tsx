import type { Meta, StoryObj } from '@storybook/react-vite'
import { CopyButton } from './copy-button'

const meta = {
  title: 'Foundation/CopyButton',
  component: CopyButton,
  args: { text: 'Hello, world!' },
} satisfies Meta<typeof CopyButton>
export default meta
type Story = StoryObj<typeof CopyButton>
export const Default: Story = {}

export const CustomCopy: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Pass `copy` where the page cannot use the clipboard itself. This one always fails.',
      },
    },
  },
  args: { copy: () => Promise.reject(new Error('Not allowed')) },
}

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      {(['icon-xs', 'icon-sm', 'icon', 'icon-lg'] as const).map((size) => (
        <CopyButton key={size} text="Hello, world!" size={size} variant="outline" />
      ))}
      <CopyButton text="Hello, world!" disabled />
    </div>
  ),
}
