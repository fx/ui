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

export const LongCommands: Story = {
  parameters: {
    docs: {
      description: { story: 'Long commands scroll. The button stays clear of what scrolls.' },
    },
  },
  args: {
    commands: [
      'npm install --save-dev typescript vite vitest @types/node @types/react @types/react-dom',
      'npm test',
    ],
    label: '',
  },
  decorators: [
    (Story) => (
      <div className="max-w-xs">
        <Story />
      </div>
    ),
  ],
}
