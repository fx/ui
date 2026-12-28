import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { Button } from '../button'
import { Checkbox } from '../checkbox'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../collapsible'
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxSearch,
} from '../combobox'
import { ConfirmDialog } from '../confirm-dialog'
import { CopyButton } from '../copy-button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '../dialog'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '../dropdown-menu'
import { Input } from '../input'
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from '../popover'
import { Progress } from '../progress'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectTrigger,
  SelectValue,
} from '../select'
import { Separator } from '../separator'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '../sheet'
import { Slider } from '../slider'
import { Switch } from '../switch'
import { Toggle } from '../toggle'
import { ToggleGroup, ToggleGroupItem } from '../toggle-group'
import { Tooltip, TooltipContent, TooltipTrigger } from '../tooltip'

type ClassName = () => string

interface Part {
  slot: string
  ui: (className: ClassName) => ReactElement
  /** A class of the component that the function leaves alone. */
  keeps?: string
  /** A class of the component, and the one from the function that takes its place. */
  replaces?: [own: string, given: string]
}

const inDialog = (children: ReactElement) => (
  <Dialog open>
    <DialogContent>{children}</DialogContent>
  </Dialog>
)
const inSheet = (children: ReactElement) => (
  <Sheet open>
    <SheetContent>{children}</SheetContent>
  </Sheet>
)
const inPopover = (children: ReactElement) => (
  <Popover open>
    <PopoverTrigger>Open</PopoverTrigger>
    <PopoverContent>{children}</PopoverContent>
  </Popover>
)
const inMenu = (children: ReactElement) => (
  <DropdownMenu open>
    <DropdownMenuTrigger>Open</DropdownMenuTrigger>
    <DropdownMenuContent>{children}</DropdownMenuContent>
  </DropdownMenu>
)
const inSelect = (children: ReactElement) => (
  <Select open>
    <SelectTrigger />
    <SelectContent>{children}</SelectContent>
  </Select>
)
const inCombobox = (children: ReactElement) => (
  <Combobox open items={['Fern']}>
    <ComboboxInput aria-label="Plant" />
    <ComboboxContent>{children}</ComboboxContent>
  </Combobox>
)

const parts: Record<string, Part> = {
  Button: {
    slot: 'button',
    ui: (className) => <Button className={className} />,
    keeps: 'inline-flex',
    replaces: ['px-4', 'px-7'],
  },
  CopyButton: {
    slot: 'copy-button',
    ui: (className) => <CopyButton text="fern" className={className} />,
    keeps: 'inline-flex',
    replaces: ['size-9', 'size-7'],
  },
  Toggle: {
    slot: 'toggle',
    ui: (className) => <Toggle className={className} />,
    keeps: 'inline-flex',
    replaces: ['px-2', 'px-7'],
  },
  ToggleGroup: {
    slot: 'toggle-group',
    ui: (className) => <ToggleGroup className={className} />,
    keeps: 'flex',
    replaces: ['gap-1', 'gap-7'],
  },
  ToggleGroupItem: {
    slot: 'toggle-group-item',
    ui: (className) => (
      <ToggleGroup>
        <ToggleGroupItem value="left" className={className} />
      </ToggleGroup>
    ),
    keeps: 'inline-flex',
    replaces: ['shrink-0', 'shrink'],
  },
  Separator: {
    slot: 'separator',
    ui: (className) => <Separator className={className} />,
    keeps: 'w-full',
    replaces: ['h-px', 'h-1'],
  },
  Input: {
    slot: 'input',
    ui: (className) => <Input className={className} />,
    keeps: 'w-full',
    replaces: ['h-(--control-md)', 'h-7'],
  },
  Checkbox: {
    slot: 'checkbox',
    ui: (className) => <Checkbox className={className} />,
    keeps: 'flex',
    replaces: ['size-4', 'size-7'],
  },
  Switch: {
    slot: 'switch',
    ui: (className) => <Switch className={className} />,
    keeps: 'inline-flex',
    replaces: ['w-9', 'w-7'],
  },
  Progress: {
    slot: 'progress',
    ui: (className) => <Progress className={className} />,
    keeps: 'relative',
    replaces: ['w-full', 'w-7'],
  },
  Slider: {
    slot: 'slider',
    ui: (className) => <Slider className={className} />,
    keeps: 'flex',
    replaces: ['w-full', 'w-7'],
  },
  Collapsible: {
    slot: 'collapsible',
    ui: (className) => <Collapsible className={className} />,
  },
  CollapsibleTrigger: {
    slot: 'collapsible-trigger',
    ui: (className) => (
      <Collapsible>
        <CollapsibleTrigger className={className} />
      </Collapsible>
    ),
  },
  CollapsibleContent: {
    slot: 'collapsible-content',
    ui: (className) => (
      <Collapsible open>
        <CollapsibleContent className={className} />
      </Collapsible>
    ),
    keeps: 'motion-safe:data-open:animate-collapsible-down',
    replaces: ['overflow-hidden', 'overflow-visible'],
  },
  TooltipTrigger: {
    slot: 'tooltip-trigger',
    ui: (className) => (
      <Tooltip>
        <TooltipTrigger className={className} />
      </Tooltip>
    ),
  },
  TooltipContent: {
    slot: 'tooltip-content',
    ui: (className) => (
      <Tooltip open>
        <TooltipTrigger />
        <TooltipContent className={className} />
      </Tooltip>
    ),
    keeps: 'bg-primary',
    replaces: ['px-3', 'px-7'],
  },
  PopoverTrigger: {
    slot: 'popover-trigger',
    ui: (className) => (
      <Popover>
        <PopoverTrigger className={className} />
      </Popover>
    ),
  },
  PopoverContent: {
    slot: 'popover-content',
    ui: (className) => (
      <Popover open>
        <PopoverContent className={className} />
      </Popover>
    ),
    keeps: 'bg-popover',
    replaces: ['w-72', 'w-7'],
  },
  PopoverTitle: {
    slot: 'popover-title',
    ui: (className) => inPopover(<PopoverTitle className={className} />),
    keeps: 'font-semibold',
    replaces: ['leading-none', 'leading-7'],
  },
  PopoverDescription: {
    slot: 'popover-description',
    ui: (className) => inPopover(<PopoverDescription className={className} />),
    keeps: 'text-muted-foreground',
    replaces: ['text-sm', 'text-lg'],
  },
  DialogTrigger: {
    slot: 'dialog-trigger',
    ui: (className) => (
      <Dialog>
        <DialogTrigger className={className} />
      </Dialog>
    ),
  },
  DialogClose: {
    slot: 'dialog-close',
    ui: (className) => (
      <Dialog open>
        <DialogContent showCloseButton={false}>
          <DialogClose className={className} />
        </DialogContent>
      </Dialog>
    ),
  },
  DialogContent: {
    slot: 'dialog-content',
    ui: (className) => (
      <Dialog open>
        <DialogContent className={className} />
      </Dialog>
    ),
    keeps: 'bg-background',
    replaces: ['max-w-lg', 'max-w-xl'],
  },
  DialogTitle: {
    slot: 'dialog-title',
    ui: (className) => inDialog(<DialogTitle className={className} />),
    keeps: 'font-semibold',
    replaces: ['text-lg', 'text-sm'],
  },
  DialogDescription: {
    slot: 'dialog-description',
    ui: (className) => inDialog(<DialogDescription className={className} />),
    keeps: 'text-muted-foreground',
    replaces: ['text-sm', 'text-lg'],
  },
  SheetTrigger: {
    slot: 'sheet-trigger',
    ui: (className) => (
      <Sheet>
        <SheetTrigger className={className} />
      </Sheet>
    ),
  },
  SheetClose: {
    slot: 'sheet-close',
    ui: (className) => (
      <Sheet open>
        <SheetContent showCloseButton={false}>
          <SheetClose className={className} />
        </SheetContent>
      </Sheet>
    ),
  },
  SheetContent: {
    slot: 'sheet-content',
    ui: (className) => (
      <Sheet open>
        <SheetContent className={className} />
      </Sheet>
    ),
    keeps: 'inset-y-0',
    replaces: ['p-6', 'p-7'],
  },
  SheetTitle: {
    slot: 'sheet-title',
    ui: (className) => inSheet(<SheetTitle className={className} />),
    keeps: 'font-semibold',
    replaces: ['text-lg', 'text-sm'],
  },
  SheetDescription: {
    slot: 'sheet-description',
    ui: (className) => inSheet(<SheetDescription className={className} />),
    keeps: 'text-muted-foreground',
    replaces: ['text-sm', 'text-lg'],
  },
  ConfirmDialog: {
    slot: 'confirm-dialog',
    ui: (className) => (
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        onConfirm={() => {}}
        title="Remove the fern?"
        className={className}
      />
    ),
    keeps: 'bg-background',
    replaces: ['max-w-lg', 'max-w-xl'],
  },
  DropdownMenuTrigger: {
    slot: 'dropdown-menu-trigger',
    ui: (className) => (
      <DropdownMenu>
        <DropdownMenuTrigger className={className} />
      </DropdownMenu>
    ),
  },
  DropdownMenuContent: {
    slot: 'dropdown-menu-content',
    ui: (className) => (
      <DropdownMenu open>
        <DropdownMenuContent className={className} />
      </DropdownMenu>
    ),
    keeps: 'bg-popover',
    replaces: ['p-1', 'p-7'],
  },
  DropdownMenuGroup: {
    slot: 'dropdown-menu-group',
    ui: (className) => inMenu(<DropdownMenuGroup className={className} />),
  },
  DropdownMenuItem: {
    slot: 'dropdown-menu-item',
    ui: (className) => inMenu(<DropdownMenuItem className={className} />),
    keeps: 'flex',
    replaces: ['px-2', 'px-7'],
  },
  DropdownMenuCheckboxItem: {
    slot: 'dropdown-menu-checkbox-item',
    ui: (className) => inMenu(<DropdownMenuCheckboxItem className={className} />),
    keeps: 'flex',
    replaces: ['pl-8', 'pl-7'],
  },
  DropdownMenuRadioGroup: {
    slot: 'dropdown-menu-radio-group',
    ui: (className) => inMenu(<DropdownMenuRadioGroup className={className} />),
  },
  DropdownMenuRadioItem: {
    slot: 'dropdown-menu-radio-item',
    ui: (className) =>
      inMenu(
        <DropdownMenuRadioGroup>
          <DropdownMenuRadioItem value="fern" className={className} />
        </DropdownMenuRadioGroup>,
      ),
    keeps: 'flex',
    replaces: ['pl-8', 'pl-7'],
  },
  DropdownMenuSeparator: {
    slot: 'dropdown-menu-separator',
    ui: (className) => inMenu(<DropdownMenuSeparator className={className} />),
    keeps: 'bg-border',
    replaces: ['h-px', 'h-1'],
  },
  DropdownMenuSubTrigger: {
    slot: 'dropdown-menu-sub-trigger',
    ui: (className) =>
      inMenu(
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className={className} />
        </DropdownMenuSub>,
      ),
    keeps: 'flex',
    replaces: ['px-2', 'px-7'],
  },
  DropdownMenuSubContent: {
    slot: 'dropdown-menu-sub-content',
    ui: (className) =>
      inMenu(
        <DropdownMenuSub open>
          <DropdownMenuSubTrigger />
          <DropdownMenuSubContent className={className} />
        </DropdownMenuSub>,
      ),
    keeps: 'bg-popover',
    replaces: ['p-1', 'p-7'],
  },
  SelectTrigger: {
    slot: 'select-trigger',
    ui: (className) => (
      <Select>
        <SelectTrigger className={className} />
      </Select>
    ),
    keeps: 'flex',
    replaces: ['px-3', 'px-7'],
  },
  SelectValue: {
    slot: 'select-value',
    ui: (className) => (
      <Select>
        <SelectTrigger>
          <SelectValue className={className} />
        </SelectTrigger>
      </Select>
    ),
    keeps: 'data-[placeholder]:text-muted-foreground',
    replaces: ['text-foreground', 'text-primary'],
  },
  SelectContent: {
    slot: 'select-content',
    ui: (className) => (
      <Select open>
        <SelectTrigger />
        <SelectContent className={className} />
      </Select>
    ),
    keeps: 'bg-popover',
    replaces: ['p-1', 'p-7'],
  },
  SelectItem: {
    slot: 'select-item',
    ui: (className) => inSelect(<SelectItem value="fern" className={className} />),
    keeps: 'flex',
    replaces: ['pl-2', 'pl-7'],
  },
  SelectGroup: {
    slot: 'select-group',
    ui: (className) => inSelect(<SelectGroup className={className} />),
    replaces: ['py-1', 'py-7'],
  },
  SelectLabel: {
    slot: 'select-label',
    ui: (className) =>
      inSelect(
        <SelectGroup>
          <SelectLabel className={className} />
        </SelectGroup>,
      ),
    keeps: 'text-muted-foreground',
    replaces: ['px-2', 'px-7'],
  },
  SelectScrollUpButton: {
    slot: 'select-scroll-up-button',
    ui: (className) => inSelect(<SelectScrollUpButton keepMounted className={className} />),
    keeps: 'flex',
    replaces: ['py-1', 'py-7'],
  },
  SelectScrollDownButton: {
    slot: 'select-scroll-down-button',
    ui: (className) => inSelect(<SelectScrollDownButton keepMounted className={className} />),
    keeps: 'flex',
    replaces: ['py-1', 'py-7'],
  },
  ComboboxSearch: {
    slot: 'combobox-search-input',
    ui: (className) =>
      inCombobox(
        <ComboboxSearch
          data-slot="combobox-search-input"
          aria-label="Search"
          className={className}
        />,
      ),
    keeps: 'bg-transparent',
    replaces: ['w-full', 'w-7'],
  },
  ComboboxContent: {
    slot: 'combobox-content',
    ui: (className) => (
      <Combobox open>
        <ComboboxInput aria-label="Plant" />
        <ComboboxContent className={className} />
      </Combobox>
    ),
    keeps: 'bg-popover',
    replaces: ['p-1', 'p-7'],
  },
  ComboboxList: {
    slot: 'combobox-list',
    ui: (className) => inCombobox(<ComboboxList className={className} />),
  },
  ComboboxEmpty: {
    slot: 'combobox-empty',
    ui: (className) => inCombobox(<ComboboxEmpty className={className} />),
    keeps: 'text-center',
    replaces: ['py-6', 'py-7'],
  },
  ComboboxItem: {
    slot: 'combobox-item',
    ui: (className) =>
      inCombobox(
        <ComboboxList>
          <ComboboxItem value="Fern" className={className} />
        </ComboboxList>,
      ),
    keeps: 'flex',
    replaces: ['pl-2', 'pl-7'],
  },
  ComboboxGroup: {
    slot: 'combobox-group',
    ui: (className) =>
      inCombobox(
        <ComboboxList>
          <ComboboxGroup className={className} />
        </ComboboxList>,
      ),
    replaces: ['py-1', 'py-7'],
  },
  ComboboxLabel: {
    slot: 'combobox-label',
    ui: (className) =>
      inCombobox(
        <ComboboxList>
          <ComboboxGroup>
            <ComboboxLabel className={className} />
          </ComboboxGroup>
        </ComboboxList>,
      ),
    keeps: 'text-muted-foreground',
    replaces: ['px-2', 'px-7'],
  },
  ComboboxChip: {
    slot: 'combobox-chip',
    ui: (className) => (
      <Combobox multiple defaultValue={['Fern']}>
        <ComboboxInput aria-label="Plants">
          <ComboboxChips>
            <ComboboxChip className={className}>Fern</ComboboxChip>
          </ComboboxChips>
        </ComboboxInput>
      </Combobox>
    ),
    keeps: 'inline-flex',
    replaces: ['px-2', 'px-7'],
  },
}

describe('a function as className', () => {
  it.each(Object.entries(parts))('works on %s', (_name, { slot, ui, keeps, replaces }) => {
    render(ui(() => ['from-function', replaces?.[1]].filter(Boolean).join(' ')))
    const element = document.querySelector(`[data-slot="${slot}"]`)
    expect(element).toHaveClass('from-function')
    if (keeps) expect(element).toHaveClass(keeps)
    if (replaces) {
      expect(element).toHaveClass(replaces[1])
      expect(element).not.toHaveClass(replaces[0])
    }
  })

  it('gets the current state', async () => {
    const className = ({ pressed }: { pressed: boolean }) => (pressed ? 'is-pressed' : undefined)
    render(
      <>
        <Toggle className={className}>Bold</Toggle>
        <ToggleGroup>
          <ToggleGroupItem value="left" className={className}>
            Left
          </ToggleGroupItem>
        </ToggleGroup>
      </>,
    )
    for (const name of ['Bold', 'Left']) {
      const toggle = screen.getByRole('button', { name })
      expect(toggle).not.toHaveClass('is-pressed')
      await userEvent.click(toggle)
      expect(toggle).toHaveClass('is-pressed', 'inline-flex')
      await userEvent.click(toggle)
      expect(toggle).not.toHaveClass('is-pressed')
    }
  })
})
