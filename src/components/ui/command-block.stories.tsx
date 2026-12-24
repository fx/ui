import type { Meta, StoryObj } from '@storybook/react-vite'
import { CommandBlock } from './command-block'

const meta = {
  title: 'Complex/CommandBlock',
  component: CommandBlock,
  args: { commands: ['npm install', 'npm run build'], label: 'Quick start' },
} satisfies Meta<typeof CommandBlock>
export default meta
type Story = StoryObj<typeof CommandBlock>
export const Default: Story = {}

export const CustomCopy: Story = {
  parameters: {
    docs: {
      description: { story: 'Pass `copy` to do something else with the commands.' },
    },
  },
  args: { copy: (text) => window.alert(text) },
}
