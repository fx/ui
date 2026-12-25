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
