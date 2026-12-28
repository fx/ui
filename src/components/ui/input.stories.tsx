import type { Meta, StoryObj } from '@storybook/react-vite'
import { Input } from './input'

const meta = {
  title: 'Foundation/Input',
  component: Input,
  args: {
    placeholder: 'Enter text...',
    disabled: false,
  },
  argTypes: {
    type: {
      control: 'select',
      options: ['text', 'email', 'password', 'number', 'search', 'tel', 'url'],
    },
    placeholder: { control: 'text' },
    disabled: { control: 'boolean' },
  },
} satisfies Meta<typeof Input>

export default meta
type Story = StoryObj<typeof Input>

export const Default: Story = {}

export const States: Story = {
  render: () => (
    <div className="flex max-w-sm flex-col gap-3">
      <Input aria-label="Name" defaultValue="Maidenhair fern" />
      <Input aria-label="Empty" placeholder="Name of the plant" />
      <Input aria-label="Disabled" disabled defaultValue="Maidenhair fern" />
      <Input aria-label="Invalid" aria-invalid defaultValue="Fern!" />
      <Input aria-label="Invalid and empty" aria-invalid placeholder="Name of the plant" />
      <Input aria-label="Picture" type="file" />
      <Input
        aria-label="Long"
        defaultValue="A climbing rose that has covered most of the wall beside the kitchen window"
      />
      <Input aria-label="Own height" className="h-10" defaultValue="40px high" />
    </div>
  ),
}
