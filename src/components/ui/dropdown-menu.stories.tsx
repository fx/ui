import { DirectionProvider } from '@base-ui/react/direction-provider'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Copy, EllipsisVertical, Pencil, Trash2 } from 'lucide-react'
import * as React from 'react'
import { Button } from './button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from './dropdown-menu'

const meta: Meta<typeof DropdownMenu> = {
  parameters: {
    docs: {
      description: { component: 'Popup transitions respect the reduced motion preference.' },
    },
  },
  title: 'Overlay/DropdownMenu',
  component: DropdownMenu,
}

export default meta
type Story = StoryObj<typeof DropdownMenu>

export const Default: Story = {
  render: () => (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>Open Menu</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Profile</DropdownMenuItem>
        <DropdownMenuItem>Settings</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem>Log out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
}

export const WithSubmenu: Story = {
  render: () => (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>Plant</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Water</DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>Move to</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuItem>Balcony</DropdownMenuItem>
            <DropdownMenuItem>Kitchen</DropdownMenuItem>
            <DropdownMenuItem>Garden</DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem>Remove</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
}

/** Every kind of item. Trigger and menu share one frame. */
export const Open: Story = {
  render: () => (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger render={<Button variant="outline" className="w-56" />}>
        Plant
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>
          <Pencil />
          Rename
          <DropdownMenuShortcut>F2</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem disabled>
          <Copy />
          Duplicate
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Columns</DropdownMenuLabel>
          <DropdownMenuCheckboxItem defaultChecked>Height</DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem>Bed</DropdownMenuCheckboxItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup defaultValue="name">
          <DropdownMenuLabel>Order</DropdownMenuLabel>
          <DropdownMenuRadioItem value="name">By name</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="height">By height</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">
          <Trash2 />
          Remove
          <DropdownMenuShortcut>Del</DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
}

const triggers = ['default', 'secondary', 'ghost'] as const

/** One menu for each look of a trigger. Two items fit its width, or make the menu wider. */
export const OpenTriggers: Story = {
  render: () => (
    <div className="flex gap-40">
      {triggers.map((variant) => (
        <DropdownMenu key={variant} defaultOpen modal={false}>
          <DropdownMenuTrigger render={<Button variant={variant} />}>Actions</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>Edit</DropdownMenuItem>
            {variant !== 'default' && <DropdownMenuItem>Move to the balcony</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      ))}
    </div>
  ),
}

/** At an icon the menu stands apart. */
export const OpenIcon: Story = {
  render: () => (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger render={<Button variant="outline" size="icon" aria-label="Actions" />}>
        <EllipsisVertical />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Rename</DropdownMenuItem>
        <DropdownMenuItem variant="destructive">Remove</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
}

export const OpenSubmenu: Story = {
  render: () => (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger render={<Button variant="outline" />}>Plant actions</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Water</DropdownMenuItem>
        <DropdownMenuSub defaultOpen>
          <DropdownMenuSubTrigger>Move to</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuItem>Balcony</DropdownMenuItem>
            <DropdownMenuItem>Kitchen</DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem>Remove</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
}

/** Long labels make the menu wider than its trigger, and then wrap. */
export const OpenLongLabels: Story = {
  render: () => (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger render={<Button variant="outline" />}>Move the fern</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Balcony</DropdownMenuItem>
        <DropdownMenuItem>
          The shelf in the corner of the kitchen, next to the window that opens to the garden
        </DropdownMenuItem>
        <DropdownMenuCheckboxItem defaultChecked>
          Tell everyone who waters the plants while you are away
        </DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
}

/** A page from right to left, for the time that the story is shown. */
function RightToLeft({ children }: { children: React.ReactNode }) {
  React.useEffect(() => {
    document.documentElement.dir = 'rtl'
    return () => document.documentElement.removeAttribute('dir')
  }, [])
  return <DirectionProvider direction="rtl">{children}</DirectionProvider>
}

export const OpenRightToLeft: Story = {
  render: () => (
    <RightToLeft>
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger render={<Button variant="outline" />}>
          قائمة النباتات
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>
            سقي
            <DropdownMenuShortcut>F2</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuCheckboxItem defaultChecked>عرض الارتفاع</DropdownMenuCheckboxItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>نقل إلى مكان آخر</DropdownMenuSubTrigger>
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>
    </RightToLeft>
  ),
}
