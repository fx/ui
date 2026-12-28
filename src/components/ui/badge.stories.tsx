import type { Meta, StoryObj } from '@storybook/react-vite'
import { Check, X } from 'lucide-react'
import type * as React from 'react'
import { Badge } from './badge'

const variants = [
  'default',
  'secondary',
  'success',
  'warning',
  'info',
  'destructive',
  'outline',
  'ghost',
] as const

const meta = {
  title: 'Foundation/Badge',
  component: Badge,
  args: {
    children: 'Badge',
    variant: 'default',
  },
  argTypes: {
    variant: {
      control: 'select',
      options: variants,
    },
  },
} satisfies Meta<typeof Badge>

export default meta
type Story = StoryObj<typeof Badge>

export const Default: Story = {}

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      {variants.map((variant) => (
        <Badge key={variant} variant={variant}>
          {variant}
        </Badge>
      ))}
      <Badge variant="success">
        <Check />
        Watered
      </Badge>
      <Badge variant="outline">A label that is as long as a short sentence</Badge>
    </div>
  ),
}

export const AsLink: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Badge render={<a href="#default">Default link</a>} />
      <Badge variant="secondary" render={<a href="#secondary">Secondary link</a>} />
      <Badge variant="destructive" render={<a href="#destructive">Destructive link</a>} />
      <Badge variant="outline" render={<a href="#outline">Outline link</a>} />
    </div>
  ),
}

export const IconOnly: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Badge>
        <Check />
      </Badge>
      <Badge variant="destructive">
        <X />
      </Badge>
      <Badge variant="secondary">
        <Check />
      </Badge>
      <Badge variant="outline">
        <X />
      </Badge>
    </div>
  ),
}

/** The host or the caller chooses other colours: by the tokens, or with classes. */
export const OwnColours: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Badge variant="success" className="bg-info-surface text-info">
        Classes
      </Badge>
      <Badge
        variant="success"
        style={{ '--success': '#4c1d95', '--success-surface': '#ede9fe' } as React.CSSProperties}
      >
        Tokens
      </Badge>
    </div>
  ),
}
