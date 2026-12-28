import type { Meta, StoryObj } from '@storybook/react-vite'
import { ChevronRight } from 'lucide-react'
import { Button } from './button'

const meta = {
  title: 'Foundation/Button',
  component: Button,
  args: {
    children: 'Button',
    variant: 'default',
    size: 'default',
    disabled: false,
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'secondary', 'destructive', 'outline', 'ghost', 'link'],
    },
    size: {
      control: 'select',
      options: ['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'],
    },
    disabled: { control: 'boolean' },
  },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof Button>

export const Default: Story = {}

const variants = ['default', 'secondary', 'destructive', 'outline', 'ghost', 'link'] as const
const sizes = ['default', 'xs', 'sm', 'lg'] as const
const iconSizes = ['icon', 'icon-xs', 'icon-sm', 'icon-lg'] as const

export const AsLink: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <Button nativeButton={false} render={<a href="#home">Default link</a>} />
      <Button
        variant="destructive"
        nativeButton={false}
        render={<a href="#delete">Destructive link</a>}
      />
      <Button variant="outline" nativeButton={false} render={<a href="#outline">Outline link</a>} />
      <Button
        variant="ghost"
        size="sm"
        nativeButton={false}
        render={<a href="#ghost">Ghost sm</a>}
      />
    </div>
  ),
}

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {variants.map((variant) => (
        <div key={variant} className="flex flex-col gap-2">
          <span className="text-xs font-medium text-muted-foreground capitalize">{variant}</span>
          <div className="flex flex-wrap items-center gap-2">
            {sizes.map((size) => (
              <Button key={`${variant}-${size}`} variant={variant} size={size}>
                {size === 'default' ? variant : size}
              </Button>
            ))}
            <Button variant={variant}>
              <ChevronRight />
              icon
            </Button>
            <Button variant={variant} disabled>
              disabled
            </Button>
            <Button variant={variant} aria-invalid>
              invalid
            </Button>
          </div>
        </div>
      ))}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium text-muted-foreground">Icon sizes</span>
        <div className="flex items-center gap-2">
          {iconSizes.map((size) => (
            <Button key={size} variant="outline" size={size} aria-label={size}>
              <ChevronRight />
            </Button>
          ))}
        </div>
      </div>
    </div>
  ),
}

/** A button grows with its text. A height of the caller wins over the size. */
export const LongLabelAndOwnSize: Story = {
  render: () => (
    <div className="flex w-56 flex-col items-start gap-3">
      <Button variant="outline" className="whitespace-normal text-start">
        <ChevronRight />
        Move every plant that needs more light to the south window
      </Button>
      <Button style={{ height: 48 }}>48px high</Button>
      <Button size="lg" className="h-6">
        24px high
      </Button>
    </div>
  ),
}
