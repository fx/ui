import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef, type ReactElement, type Ref } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AlertDialog, AlertDialogTrigger } from '../alert-dialog'
import { Badge } from '../badge'
import { Button } from '../button'
import { Collapsible, CollapsibleTrigger } from '../collapsible'
import { Combobox, ComboboxTrigger } from '../combobox'
import { Dialog, DialogTrigger } from '../dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '../dropdown-menu'
import { Popover, PopoverTrigger } from '../popover'
import { Select, SelectTrigger } from '../select'
import { Sheet, SheetTrigger } from '../sheet'
import { Tooltip, TooltipProvider, TooltipTrigger } from '../tooltip'

interface ComposedProps {
  render: ReactElement
  className: string
  onMouseDown: () => void
}

type Ui = (props: ComposedProps, ref: Ref<never>, native: boolean) => ReactElement

const button = (native: boolean) => (native ? {} : { nativeButton: false as const })

const components: [string, Ui][] = [
  ['Button', (props, ref, native) => <Button {...props} {...button(native)} ref={ref} />],
  ['Badge', (props, ref) => <Badge {...props} ref={ref} />],
  [
    'AlertDialogTrigger',
    (props, ref, native) => (
      <AlertDialog>
        <AlertDialogTrigger {...props} {...button(native)} ref={ref} />
      </AlertDialog>
    ),
  ],
  [
    'CollapsibleTrigger',
    (props, ref, native) => (
      <Collapsible>
        <CollapsibleTrigger {...props} {...button(native)} ref={ref} />
      </Collapsible>
    ),
  ],
  [
    'ComboboxTrigger',
    (props, ref, native) => (
      <Combobox items={[]}>
        <ComboboxTrigger {...props} {...button(native)} ref={ref} />
      </Combobox>
    ),
  ],
  [
    'DialogTrigger',
    (props, ref, native) => (
      <Dialog>
        <DialogTrigger {...props} {...button(native)} ref={ref} />
      </Dialog>
    ),
  ],
  [
    'DropdownMenuTrigger',
    (props, ref, native) => (
      <DropdownMenu>
        <DropdownMenuTrigger {...props} {...button(native)} ref={ref} />
      </DropdownMenu>
    ),
  ],
  [
    'DropdownMenuSubTrigger',
    (props, ref, native) => (
      <DropdownMenu open>
        <DropdownMenuContent>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger {...props} nativeButton={native} ref={ref} />
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
  ],
  [
    'PopoverTrigger',
    (props, ref, native) => (
      <Popover>
        <PopoverTrigger {...props} {...button(native)} ref={ref} />
      </Popover>
    ),
  ],
  [
    'SelectTrigger',
    (props, ref, native) => (
      <Select>
        <SelectTrigger {...props} {...button(native)} ref={ref} />
      </Select>
    ),
  ],
  [
    'SheetTrigger',
    (props, ref, native) => (
      <Sheet>
        <SheetTrigger {...props} {...button(native)} ref={ref} />
      </Sheet>
    ),
  ],
  [
    'TooltipTrigger',
    (props, ref) => (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger {...props} ref={ref} />
        </Tooltip>
      </TooltipProvider>
    ),
  ],
]

describe.each(components)('%s with render', (_name, ui) => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each([
    [
      'a link',
      'A',
      (onMouseDown: () => void, ref: Ref<never>) => (
        <a href="#top" ref={ref} className="element-class" onMouseDown={onMouseDown}>
          Go
        </a>
      ),
    ],
    [
      'a Button',
      'BUTTON',
      (onMouseDown: () => void, ref: Ref<never>) => (
        <Button ref={ref} className="element-class" onMouseDown={onMouseDown}>
          Go
        </Button>
      ),
    ],
  ])('merges its props with those of %s', async (_element, tag, element) => {
    const onMouseDown = vi.fn()
    const onElementMouseDown = vi.fn()
    const ref = createRef<never>()
    const elementRef = createRef<never>()
    render(
      ui(
        { render: element(onElementMouseDown, elementRef), className: 'caller-class', onMouseDown },
        ref,
        tag === 'BUTTON',
      ),
    )

    const node = screen.getByText('Go')
    expect(node.tagName).toBe(tag)
    expect(node).toHaveClass('caller-class', 'element-class')
    expect(ref.current).toBe(node)
    expect(elementRef.current).toBe(node)
    await userEvent.click(node)
    expect(onMouseDown).toHaveBeenCalledTimes(1)
    expect(onElementMouseDown).toHaveBeenCalledTimes(1)
    expect(console.error).not.toHaveBeenCalled()
  })
})
