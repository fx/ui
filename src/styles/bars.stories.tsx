import type { Meta, StoryObj } from '@storybook/react-vite'
import { Check } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Switch } from '@/components/ui/switch'
import { TextLink } from '@/components/ui/text-link'
import { Toggle } from '@/components/ui/toggle'

const meta = {
  title: 'Foundation/Bars',
  parameters: {
    docs: {
      description: {
        component:
          'The classes `bar-highlight` and `bar-selected` colour a highlighted option and a selected row. What is inside stays readable without knowing about the bar.',
      },
    },
  },
} satisfies Meta

export default meta
type Story = StoryObj

const statuses = ['success', 'warning', 'info', 'destructive'] as const

function Contents() {
  return (
    <>
      <Check className="size-4" />
      <span>Fern</span>
      <span className="text-muted-foreground">secondary</span>
      <span className="text-success">good</span>
      <span className="text-destructive">bad</span>
      <TextLink href="#fern">link</TextLink>
      {statuses.map((variant) => (
        <Badge key={variant} variant={variant}>
          {variant}
        </Badge>
      ))}
      <Badge>default</Badge>
      <Badge variant="outline">outline</Badge>
      <Avatar label="Ada Lovelace" size="sm" />
      <Avatar label="Ada Lovelace" size="sm" tone="inverse" />
      <Checkbox aria-label="Unchecked" />
      <Checkbox aria-label="Checked" defaultChecked />
      <Switch aria-label="Off" />
      <Switch aria-label="On" defaultChecked />
      <Progress aria-label="Progress" value={40} className="w-16" />
      <Input aria-label="Name" placeholder="Placeholder" className="w-32" />
      <Input aria-label="Invalid" aria-invalid placeholder="Invalid" className="w-32" />
      {(['default', 'outline', 'secondary', 'ghost', 'destructive', 'link'] as const).map(
        (variant) => (
          <Button key={variant} variant={variant} size="xs">
            {variant}
          </Button>
        ),
      )}
      <Toggle size="sm" defaultPressed>
        pressed
      </Toggle>
    </>
  )
}

export const Rows: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      {['', 'hover:bg-accent', 'bar-highlight', 'bar-selected relative mark-start'].map((bar) => (
        <div key={bar} className={`flex flex-wrap items-center gap-2 px-3 py-1 ${bar}`}>
          <Contents />
        </div>
      ))}
    </div>
  ),
}
