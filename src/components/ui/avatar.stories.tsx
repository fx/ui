import type { Meta, StoryObj } from '@storybook/react-vite'
import { Bot } from 'lucide-react'
import { Fragment } from 'react'
import { Avatar } from './avatar'

const meta: Meta<typeof Avatar> = {
  title: 'Foundation/Avatar',
  component: Avatar,
  args: { label: 'Ada Lovelace' },
  argTypes: {
    tone: { control: 'select', options: ['neutral', 'inverse', 1, 2, 3, 4, 5, 6, 7, 8] },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
  },
}

export default meta
type Story = StoryObj<typeof Avatar>

export const Default: Story = {}

export const Tones: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <Avatar label="Ada Lovelace" />
      <Avatar label="Build Bot" tone="inverse" icon={<Bot />} />
      {([1, 2, 3, 4, 5, 6, 7, 8] as const).map((tone) => (
        <Avatar key={tone} label={`Identity ${tone}`} initials={`${tone}`} tone={tone} />
      ))}
    </div>
  ),
}

/** 20px and 28px, with initials or an icon. The corners follow the radius of the theme. */
export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      {(['sm', 'md'] as const).map((size) => (
        <Fragment key={size}>
          <Avatar label="Grace Hopper" size={size} />
          <Avatar label="Grace Hopper" size={size} tone="inverse" />
          <Avatar label="Grace Hopper" size={size} tone={5} />
          <Avatar label="Build Bot" size={size} tone={5} icon={<Bot />} />
        </Fragment>
      ))}
    </div>
  ),
}

/** The page, a card, an inset and the two bars. */
export const Surfaces: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-2">
      {['', 'bg-card', 'bg-muted', 'bar-highlight', 'bar-selected'].map((surface) => (
        <div key={surface} className={`flex items-center gap-2 p-2 ${surface}`}>
          <Avatar label="Ada Lovelace" />
          <Avatar label="Build Bot" tone="inverse" icon={<Bot />} />
          <Avatar label="Grace Hopper" tone={5} />
          {surface || 'page'}
        </div>
      ))}
    </div>
  ),
}
