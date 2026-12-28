import { DirectionProvider } from '@base-ui/react/direction-provider'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '../combobox'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '../dropdown-menu'
import {
  Select,
  SelectContent,
  type SelectContentProps,
  SelectItem,
  SelectTrigger,
} from '../select'

const boxes = () => document.querySelectorAll('[data-slot=option-box]')

function PlantSelect({ content, multiple }: { content?: SelectContentProps; multiple?: boolean }) {
  return (
    <Select multiple={multiple ?? false}>
      <SelectTrigger aria-label="Plant">Plant</SelectTrigger>
      <SelectContent {...content}>
        <SelectItem value="fern">Fern</SelectItem>
        <SelectItem value="rose">Rose</SelectItem>
      </SelectContent>
    </Select>
  )
}

function PlantCombobox({ multiple }: { multiple: boolean }) {
  return (
    <Combobox items={['Fern', 'Rose']} multiple={multiple} defaultOpen>
      <ComboboxInput aria-label="Plant">
        {multiple && (
          <ComboboxChips>
            {(value) => <ComboboxChip key={String(value)}>{String(value)}</ComboboxChip>}
          </ComboboxChips>
        )}
      </ComboboxInput>
      <ComboboxContent>
        <ComboboxList>
          {(name: string) => (
            <ComboboxItem key={name} value={name}>
              {name}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

describe('option boxes', () => {
  it('gives each option of a multiple select one box and one action', async () => {
    const user = userEvent.setup()
    render(<PlantSelect multiple />)
    await user.click(screen.getByRole('combobox'))
    const options = screen.getAllByRole('option')
    expect(boxes()).toHaveLength(2)
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(options[0]).toHaveAccessibleName('Fern')
    // A press on the box is a press on the option.
    await user.click(boxes()[0] as Element)
    expect(options[0]).toHaveAttribute('aria-selected', 'true')
    expect(options[1]).toHaveAttribute('aria-selected', 'false')
  })

  it('gives each option of a multiple combobox a box, and a single one none', () => {
    const { unmount } = render(<PlantCombobox multiple />)
    expect(boxes()).toHaveLength(2)
    unmount()
    render(<PlantCombobox multiple={false} />)
    expect(boxes()).toHaveLength(0)
  })

  it('gives a checkbox item a box, and other items none', () => {
    render(
      <DropdownMenu open>
        <DropdownMenuTrigger>Plant</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Water</DropdownMenuItem>
          <DropdownMenuCheckboxItem>Shade</DropdownMenuCheckboxItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    )
    expect(boxes()).toHaveLength(1)
    expect(screen.getByRole('menuitemcheckbox', { name: 'Shade' })).toContainElement(
      boxes()[0] as HTMLElement,
    )
  })
})

/** All elements at one place, as a trigger and its list with the same start edge. */
function placeAll({ left = 0 }: { left?: number } = {}) {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    // Without a layout, Base UI may choose either side.
    const { side } = this.dataset
    if (side === undefined) return new DOMRect(0, 0, 100, 28)
    return new DOMRect(left, side === 'top' ? -27 : 27, 100, 28)
  })
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100)
}

describe('a joined list', () => {
  afterEach(() => vi.restoreAllMocks())

  const joined = () => document.querySelectorAll('[data-joined]')

  it('marks the trigger and the popup while the list is open', async () => {
    placeAll()
    const user = userEvent.setup()
    render(<PlantSelect />)
    const trigger = screen.getByRole('combobox')
    expect(joined()).toHaveLength(0)
    await user.click(trigger)
    await vi.waitFor(() => expect(joined()).toHaveLength(2))
    expect(trigger).toHaveAttribute('data-joined')
    await user.keyboard('{Escape}')
    await vi.waitFor(() => expect(trigger).not.toHaveAttribute('data-joined'))
  })

  it('follows a popup that another element replaces', async () => {
    placeAll()
    const user = userEvent.setup()
    const { rerender } = render(<PlantSelect />)
    await user.click(screen.getByRole('combobox'))
    await vi.waitFor(() => expect(joined()).toHaveLength(2))
    const old = document.querySelector('[data-slot=select-content]')
    rerender(<PlantSelect content={{ render: <section /> }} />)
    const current = document.querySelector('[data-slot=select-content]')
    expect(current?.localName).toBe('section')
    expect(current).not.toBe(old)
    await vi.waitFor(() => expect(current).toHaveAttribute('data-joined'))
    expect(old).not.toHaveAttribute('data-joined')
    expect(joined()).toHaveLength(2)
  })

  it('marks nothing when the list starts elsewhere', async () => {
    placeAll({ left: 20 })
    render(<PlantCombobox multiple={false} />)
    await screen.findAllByRole('option')
    expect(joined()).toHaveLength(0)
  })

  it.each([
    { side: 'bottom' },
    { align: 'start' },
    { position: 'item-aligned' },
  ] satisfies SelectContentProps[])('leaves %o to the page', async (content) => {
    placeAll()
    const user = userEvent.setup()
    render(<PlantSelect content={content} />)
    await user.click(screen.getByRole('combobox'))
    await screen.findAllByRole('option')
    expect(joined()).toHaveLength(0)
  })

  it('marks nothing at an icon', async () => {
    placeAll()
    render(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger aria-label="Actions">
          <svg />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Water</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    )
    await screen.findByRole('menuitem')
    expect(joined()).toHaveLength(0)
  })
})

describe('the direction of a submenu', () => {
  function PlantMenu() {
    return (
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>Plant</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>Move to</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem>Balcony</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  it.each([
    [undefined, '{ArrowRight}', false],
    ['ltr', '{ArrowRight}', false],
    ['rtl', '{ArrowLeft}', true],
  ] as const)('is that of the provider, %s: key %s', async (direction, key, turned) => {
    const user = userEvent.setup()
    render(
      direction ? (
        <DirectionProvider direction={direction}>
          <PlantMenu />
        </DirectionProvider>
      ) : (
        <PlantMenu />
      ),
    )
    const trigger = await screen.findByRole('menuitem', { name: 'Move to' })
    const chevron = trigger.querySelector('svg')
    if (turned) expect(chevron).toHaveClass('rotate-180')
    else expect(chevron?.getAttribute('class')).not.toContain('rotate')
    trigger.focus()
    await user.keyboard(key)
    expect(await screen.findByRole('menuitem', { name: 'Balcony' })).toBeInTheDocument()
  })
})
