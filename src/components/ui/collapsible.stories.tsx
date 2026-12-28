import type { Meta, StoryObj } from '@storybook/react-vite'
import { ChevronRight, Leaf } from 'lucide-react'
import { Button } from './button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './collapsible'

const meta: Meta<typeof Collapsible> = {
  title: 'Container/Collapsible',
  component: Collapsible,
}

export default meta
type Story = StoryObj<typeof Collapsible>

export const Default = {
  render: (args) => (
    <Collapsible {...args} className="w-80">
      <CollapsibleTrigger render={<Button variant="outline" className="w-full justify-between" />}>
        Toggle content
      </CollapsibleTrigger>
      <CollapsibleContent>
        <p className="p-3">This is the collapsible content.</p>
      </CollapsibleContent>
    </Collapsible>
  ),
} satisfies Story

export const Open: Story = { args: { defaultOpen: true }, render: Default.render }

/** An icon in the trigger takes the place of the chevron, so it has to turn itself. */
export const OwnIndicator: Story = {
  render: (args) => (
    <Collapsible {...args}>
      <CollapsibleTrigger render={<Button variant="ghost" />}>
        <ChevronRight className="transition-transform in-data-panel-open:rotate-90 motion-reduce:transition-none" />
        Toggle content
      </CollapsibleTrigger>
      <CollapsibleContent className="ps-3">Content</CollapsibleContent>
    </Collapsible>
  ),
}

/** With `indicator`, the chevron stays beside an icon that is only decoration, or goes away. */
export const WithDecoration: Story = {
  render: (args) => (
    <div className="flex flex-col items-start gap-2">
      <Collapsible {...args}>
        <CollapsibleTrigger indicator render={<Button variant="outline" />}>
          <Leaf />
          Fern
        </CollapsibleTrigger>
        <CollapsibleContent className="p-3">In the north bed</CollapsibleContent>
      </Collapsible>
      <Collapsible {...args}>
        <CollapsibleTrigger indicator={false} render={<Button variant="outline" />}>
          Without a chevron
        </CollapsibleTrigger>
        <CollapsibleContent className="p-3">Content</CollapsibleContent>
      </Collapsible>
    </div>
  ),
}

/** Without a style of its own, the trigger is plain text with a chevron. */
export const PlainTrigger: Story = {
  render: (args) => (
    <Collapsible {...args}>
      <CollapsibleTrigger>Toggle content</CollapsibleTrigger>
      <CollapsibleContent>Content</CollapsibleContent>
    </Collapsible>
  ),
}

export const CustomTrigger: Story = {
  render: () => (
    <Collapsible>
      <CollapsibleTrigger
        nativeButton={false}
        render={<div className="cursor-pointer border p-2" />}
      >
        Toggle content
      </CollapsibleTrigger>
      <CollapsibleContent>Content</CollapsibleContent>
    </Collapsible>
  ),
}
