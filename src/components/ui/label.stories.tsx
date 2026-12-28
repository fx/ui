import type { Meta, StoryObj } from '@storybook/react-vite'
import { Checkbox } from './checkbox'
import { Input } from './input'
import { Label } from './label'

const meta = {
  title: 'Foundation/Label',
  component: Label,
  args: {
    children: 'Email address',
  },
  argTypes: {
    htmlFor: { control: 'text' },
    children: { control: 'text' },
  },
} satisfies Meta<typeof Label>

export default meta
type Story = StoryObj<typeof Label>

export const Default: Story = {}

export const WithControls: Story = {
  render: () => (
    <div className="flex w-64 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Label htmlFor="label-name">Name</Label>
        <Input id="label-name" defaultValue="Maidenhair fern" />
      </div>
      <div className="flex items-center gap-2">
        <Checkbox id="label-shade" disabled />
        <Label htmlFor="label-shade">Needs shade, which cannot change</Label>
      </div>
      <Label>A long label that takes more than one line in a narrow column of a form</Label>
    </div>
  ),
}
