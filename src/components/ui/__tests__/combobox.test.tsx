import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { type ComponentProps, createRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  type ComboboxInputProps,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  type ComboboxProps,
  ComboboxSearch,
  ComboboxSeparator,
} from '../combobox'
import { Dialog, DialogContent, DialogTitle } from '../dialog'
import { Sheet, SheetContent, SheetTitle } from '../sheet'

interface Fruit {
  label: string
  value: string
}

const fruits: Fruit[] = [
  { label: 'Apple', value: 'apple' },
  { label: 'Banana', value: 'banana' },
  { label: 'Cherry', value: 'cherry' },
]
const appleAndCherry: Fruit[] = [
  { label: 'Apple', value: 'apple' },
  { label: 'Cherry', value: 'cherry' },
]

type FruitProps<Multiple extends boolean> = Omit<ComboboxProps<Fruit, Multiple>, 'children'> & {
  input?: ComboboxInputProps
  content?: ComponentProps<typeof ComboboxContent>
}

function FruitCombobox<Multiple extends boolean = false>({
  input,
  content,
  ...props
}: FruitProps<Multiple>) {
  return (
    <Combobox items={fruits} {...props}>
      <ComboboxInput {...input} />
      <ComboboxContent {...content}>
        {props.variant === 'dropdown' && <ComboboxSearch placeholder="Search..." />}
        <ComboboxEmpty />
        <ComboboxList>
          {(item: Fruit) => (
            <ComboboxItem key={item.value} value={item}>
              {item.label}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

function FruitChips(props: Omit<FruitProps<true>, 'multiple'>) {
  const chips = (
    <ComboboxChips>
      {(value) => {
        const { label, value: key } = value as Fruit
        return <ComboboxChip key={key}>{label}</ComboboxChip>
      }}
    </ComboboxChips>
  )
  return <FruitCombobox multiple {...props} input={{ children: chips, ...props.input }} />
}

function getBySlot(slot: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-slot="${slot}"]`)
  if (!element) throw new Error(`Could not find element with data-slot="${slot}"`)
  return element
}

const chipTexts = () =>
  [...document.querySelectorAll('[data-slot="combobox-chip"]')].map((chip) => chip.textContent)

describe('Combobox', () => {
  it('keeps non-portaled content within its container and supports keyboard selection', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(
      <div data-testid="container">
        <FruitCombobox
          onValueChange={onValueChange}
          input={{ 'aria-label': 'Fruit' }}
          content={{ portal: false }}
        />
      </div>,
    )
    const input = screen.getByRole('combobox', { name: 'Fruit' })
    await user.click(input)
    await user.keyboard('{ArrowDown}')
    const list = await screen.findByRole('listbox')
    expect(screen.getByTestId('container')).toContainElement(list)
    expect(input).toHaveAttribute('aria-expanded', 'true')
    expect(input).toHaveAttribute('aria-activedescendant')
    await user.keyboard('{Enter}')
    expect(onValueChange).toHaveBeenCalledWith(
      expect.objectContaining({ label: 'Apple' }),
      expect.anything(),
    )
  })

  it('portals content to the body by default', async () => {
    const user = userEvent.setup()
    render(
      <div data-testid="container">
        <FruitCombobox />
      </div>,
    )
    await user.click(screen.getByRole('combobox'))
    expect(screen.getByTestId('container')).not.toContainElement(await screen.findByRole('listbox'))
  })

  it('keeps the associated label exposed while a local list in a sheet is open', async () => {
    const user = userEvent.setup()
    render(
      <Sheet defaultOpen>
        <SheetContent>
          <SheetTitle>Pick a fruit</SheetTitle>
          <label htmlFor="fruit-input">Fruit</label>
          <FruitCombobox input={{ id: 'fruit-input' }} content={{ portal: false }} />
        </SheetContent>
      </Sheet>,
    )
    const input = screen.getByRole('combobox', { name: 'Fruit' })
    const label = screen.getByText('Fruit')
    await user.click(input)
    expect(await screen.findByRole('listbox')).toBeInTheDocument()
    expect(label.closest('[aria-hidden="true"]')).toBeNull()
    expect(input).toHaveAccessibleName('Fruit')
    await user.keyboard('{ArrowDown}{Escape}')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(input).toHaveFocus()
    expect(label.closest('[aria-hidden="true"]')).toBeNull()
  })

  it('keeps the name from an aria-labelledby element while a portaled list is open', async () => {
    const user = userEvent.setup()
    render(
      <div>
        <span id="fruit-label">Choose fruit</span>
        <FruitCombobox input={{ 'aria-labelledby': 'fruit-label' }} />
      </div>,
    )
    const input = screen.getByRole('combobox', { name: 'Choose fruit' })
    await user.click(input)
    expect(await screen.findByRole('listbox')).toBeInTheDocument()
    expect(input).toHaveAccessibleName('Choose fruit')
    expect(screen.getByRole('combobox', { name: 'Choose fruit' })).toBe(input)
  })

  it('closes the list before the enclosing dialog on Escape', async () => {
    const user = userEvent.setup()
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Choose fruit</DialogTitle>
          <FruitCombobox content={{ portal: false }} />
        </DialogContent>
      </Dialog>,
    )
    await user.click(screen.getByRole('combobox'))
    expect(await screen.findByRole('listbox')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('says so when nothing matches', async () => {
    const user = userEvent.setup()
    render(<FruitCombobox />)
    await user.type(screen.getByRole('combobox'), 'zzz')
    expect(await screen.findByText('No results found.')).toHaveAttribute(
      'data-slot',
      'combobox-empty',
    )
  })

  it('says so too when the message is null', async () => {
    render(
      <Combobox items={[]} defaultOpen>
        <ComboboxInput />
        <ComboboxContent>
          <ComboboxEmpty>{null}</ComboboxEmpty>
        </ComboboxContent>
      </Combobox>,
    )
    expect(await screen.findByText('No results found.')).toBeInTheDocument()
  })

  it('renders separator with data-slot', () => {
    render(<ComboboxSeparator data-testid="sep" />)
    expect(screen.getByTestId('sep')).toHaveAttribute('data-slot', 'combobox-separator')
  })

  describe('input', () => {
    it('puts className on the box, and other props and the ref on the input', () => {
      const ref = createRef<HTMLInputElement>()
      render(<FruitCombobox input={{ ref, className: 'w-80', placeholder: 'Search...' }} />)
      const input = screen.getByPlaceholderText('Search...')
      expect(input).toBeInstanceOf(HTMLInputElement)
      expect(ref.current).toBe(input)
      expect(input).toHaveAttribute('data-slot', 'combobox-input')
      expect(input).not.toHaveClass('w-80')
      const box = getBySlot('combobox-anchor')
      expect(box).toHaveClass('w-80', 'border-input')
      expect(box).toContainElement(input)
    })

    it('opens the list with a named arrow button that is not a tab stop', async () => {
      const user = userEvent.setup()
      render(<FruitCombobox />)
      const arrow = screen.getByRole('button', { name: 'Show options' })
      await user.tab()
      expect(screen.getByRole('combobox')).toHaveFocus()
      await user.tab()
      expect(arrow).not.toHaveFocus()
      await user.click(arrow)
      expect(await screen.findByRole('listbox')).toBeInTheDocument()
      expect(screen.getByRole('combobox')).toHaveFocus()
      expect(getBySlot('combobox-anchor')).toHaveAttribute('data-popup-open')
    })

    it('disables the arrow button with the input', () => {
      render(<FruitCombobox input={{ disabled: true }} />)
      expect(screen.getByRole('combobox')).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Show options' })).toBeDisabled()
    })

    it('takes the focus when the empty space in the box is pressed', async () => {
      const user = userEvent.setup()
      render(<FruitCombobox />)
      await user.click(getBySlot('combobox-anchor'))
      expect(screen.getByRole('combobox')).toHaveFocus()
    })

    it('applies the xs size to the input, the box and the items', () => {
      render(<FruitCombobox size="xs" defaultOpen input={{ className: 'custom-xs' }} />)
      expect(getBySlot('combobox-input')).toHaveClass('h-[calc(var(--control-xs)-0.25rem)]')
      expect(getBySlot('combobox-anchor')).toHaveClass('p-[calc(0.125rem-1px)]', 'custom-xs')
      expect(getBySlot('combobox-item')).toHaveClass('text-ui-sm')
    })
  })

  it('loads its items while the consumer controls the value and the text', async () => {
    const user = userEvent.setup()
    function RemoteFruit() {
      const [items, setItems] = useState<Fruit[]>([])
      const [value, setValue] = useState<Fruit | null>(null)
      return (
        <>
          <FruitCombobox
            items={items}
            filter={null}
            value={value}
            onValueChange={setValue}
            onInputValueChange={async (text) => {
              await Promise.resolve()
              setItems(fruits.filter((fruit) => fruit.value.includes(text.toLowerCase())))
            }}
          />
          <output>{value?.value}</output>
        </>
      )
    }
    render(<RemoteFruit />)
    await user.type(screen.getByRole('combobox'), 'che')
    await user.click(await screen.findByRole('option', { name: 'Cherry' }))
    expect(screen.getByRole('status')).toHaveTextContent('cherry')
    expect(screen.getByRole('combobox')).toHaveValue('Cherry')
  })

  it('keeps a controlled value that the consumer does not change', async () => {
    const user = userEvent.setup()
    const onValueChange = vi.fn()
    render(<FruitChips value={appleAndCherry} onValueChange={onValueChange} />)
    await user.click(screen.getByRole('button', { name: 'Remove Apple' }))
    expect(onValueChange).toHaveBeenCalledWith([appleAndCherry[1]], expect.anything())
    expect(chipTexts()).toEqual(['Apple', 'Cherry'])
  })

  it('disables every part', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    render(<FruitChips disabled defaultValue={appleAndCherry} />)
    expect(screen.getByRole('combobox')).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Show options' })).toBeDisabled()
    const remove = screen.getByRole('button', { name: 'Remove Apple' })
    expect(remove).toHaveAttribute('aria-disabled', 'true')
    await user.click(remove)
    expect(chipTexts()).toEqual(['Apple', 'Cherry'])
  })

  describe.each(['default', 'dropdown'] as const)('disabled input with chips (%s)', (variant) => {
    function renderChips(props: ComponentProps<typeof FruitChips>) {
      const onChipKeyDown = vi.fn()
      const chips = (
        <ComboboxChips>
          {(value) => {
            const { label, value: key } = value as Fruit
            return (
              <ComboboxChip key={key} onKeyDown={onChipKeyDown}>
                {label}
              </ComboboxChip>
            )
          }}
        </ComboboxChips>
      )
      const input = { children: chips, ...props.input }
      render(
        <FruitChips variant={variant} defaultValue={appleAndCherry} {...props} input={input} />,
      )
      return { onChipKeyDown, chip: getBySlot('combobox-chip') }
    }
    const removeApple = () => screen.getByRole('button', { name: 'Remove Apple' })

    it('disables the chips and their remove buttons', () => {
      const { chip } = renderChips({ input: { disabled: true } })
      expect(chip).toHaveAttribute('aria-disabled', 'true')
      expect(removeApple()).toHaveAttribute('aria-disabled', 'true')
      fireEvent.click(removeApple())
      fireEvent.keyDown(removeApple(), { key: 'Enter' })
      expect(chipTexts()).toEqual(['Apple', 'Cherry'])
    })

    it.each(['Delete', 'Backspace'])('keeps the value of a focused chip on %s', (key) => {
      const { chip, onChipKeyDown } = renderChips({ input: { disabled: true } })
      chip.focus()
      fireEvent.keyDown(chip, { key })
      expect(chipTexts()).toEqual(['Apple', 'Cherry'])
      expect(onChipKeyDown).toHaveBeenCalledOnce()
    })

    it('leaves the chips enabled otherwise', () => {
      const { chip, onChipKeyDown } = renderChips({})
      expect(chip).not.toHaveAttribute('aria-disabled')
      expect(removeApple()).not.toHaveAttribute('aria-disabled', 'true')
      fireEvent.keyDown(chip, { key: 'Delete' })
      expect(chipTexts()).toEqual(['Cherry'])
      expect(onChipKeyDown).toHaveBeenCalledOnce()
    })

    it('cannot enable the parts of a disabled combobox', () => {
      const { chip } = renderChips({ disabled: true, input: { disabled: false } })
      expect(getBySlot('combobox-input')).toBeDisabled()
      expect(chip).toHaveAttribute('aria-disabled', 'true')
      expect(removeApple()).toHaveAttribute('aria-disabled', 'true')
      fireEvent.click(removeApple())
      fireEvent.keyDown(chip, { key: 'Delete' })
      expect(chipTexts()).toEqual(['Apple', 'Cherry'])
    })
  })

  it('leaves the value out of a form only when the whole combobox is disabled', () => {
    const { container, rerender } = render(<form />)
    const submitted = (props: ComponentProps<typeof FruitChips>) => {
      rerender(
        <form>
          <FruitChips name="fruit" defaultValue={appleAndCherry} {...props} />
        </form>,
      )
      const form = container.querySelector('form') as HTMLFormElement
      return new FormData(form).getAll('fruit')
    }
    expect(submitted({ input: { disabled: true } })).toEqual(['apple', 'cherry'])
    expect(submitted({ disabled: true })).toEqual([])
  })

  it('disables the dropdown button', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    render(<FruitCombobox variant="dropdown" disabled />)
    const trigger = getBySlot('combobox-input')
    expect(trigger).toBeDisabled()
    await user.click(trigger)
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  describe('groups', () => {
    it('names the group after its label', () => {
      render(
        <Combobox defaultOpen>
          <ComboboxInput aria-label="Food" />
          <ComboboxContent>
            <ComboboxList>
              <ComboboxGroup>
                <ComboboxLabel>Fruits</ComboboxLabel>
                <ComboboxItem value="apple">Apple</ComboboxItem>
              </ComboboxGroup>
            </ComboboxList>
          </ComboboxContent>
        </Combobox>,
      )
      const group = screen.getByRole('group', { name: 'Fruits' })
      expect(group).toHaveAttribute('data-slot', 'combobox-group')
      expect(group).toContainElement(screen.getByRole('option', { name: 'Apple' }))
      expect(screen.getByText('Fruits')).toHaveAttribute('data-slot', 'combobox-label')
    })
  })

  describe('dropdown variant', () => {
    it('renders one button instead of an input', () => {
      const ref = createRef<HTMLButtonElement>()
      render(
        <FruitCombobox
          variant="dropdown"
          input={{ ref, className: 'max-w-40', 'aria-label': 'Fruit' }}
        />,
      )
      const trigger = screen.getByRole('combobox', { name: 'Fruit' })
      expect(trigger).toBeInstanceOf(HTMLButtonElement)
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
      expect(trigger).toHaveAttribute('data-slot', 'combobox-input')
      expect(ref.current).toBe(trigger)
      expect(getBySlot('combobox-anchor')).toHaveClass('max-w-40', 'border-input')
    })

    it('shows the placeholder without a value', () => {
      render(<FruitCombobox variant="dropdown" input={{ placeholder: 'Select fruit...' }} />)
      expect(screen.getByText('Select fruit...')).toBeInTheDocument()
    })

    it('has a default placeholder, also for no values', () => {
      render(<FruitCombobox variant="dropdown" multiple defaultValue={[]} />)
      expect(screen.getByText('Select...')).toBeInTheDocument()
    })

    it.each([
      ['a value', false, { label: '', value: 'none' }],
      ['values', true, [{ label: '', value: 'none' }]],
    ])('shows no placeholder for %s with an empty label', (_, multiple, value) => {
      render(
        <Combobox items={fruits} variant="dropdown" multiple={multiple} defaultValue={value}>
          <ComboboxInput />
        </Combobox>,
      )
      expect(getBySlot('combobox-input')).toHaveTextContent(/^$/)
    })

    it('matches defaultValue by structural equality (not referential)', () => {
      render(
        <FruitCombobox
          variant="dropdown"
          defaultOpen
          defaultValue={{ label: 'Cherry', value: 'cherry' }}
        />,
      )
      expect(getBySlot('combobox-input')).toHaveTextContent('Cherry')
      expect(screen.getByRole('option', { name: 'Cherry' })).toHaveAttribute(
        'aria-selected',
        'true',
      )
    })

    it('searches in the popup and shows the chosen value', async () => {
      const user = userEvent.setup()
      render(<FruitCombobox variant="dropdown" />)
      await user.click(getBySlot('combobox-input'))
      const search = await screen.findByPlaceholderText('Search...')
      expect(getBySlot('combobox-search')).toContainElement(search)
      await user.type(search, 'ban')
      const options = within(screen.getByRole('listbox')).getAllByRole('option')
      expect(options.map((option) => option.textContent)).toEqual(['Banana'])
      await user.click(screen.getByRole('option', { name: 'Banana' }))
      expect(getBySlot('combobox-input')).toHaveTextContent('Banana')
    })

    it('applies the xs size to the button', () => {
      render(<FruitCombobox variant="dropdown" size="xs" />)
      expect(getBySlot('combobox-input')).toHaveClass('py-(--control-pad-xs)', 'text-ui-sm')
    })

    it('joins the values of a multi-select with commas', () => {
      render(<FruitCombobox variant="dropdown" multiple defaultValue={appleAndCherry} />)
      expect(screen.getByText('Apple, Cherry')).toBeInTheDocument()
    })
  })

  describe('chips', () => {
    it('draws a chip per value, in the box and before the input', () => {
      render(<FruitChips defaultValue={appleAndCherry} />)
      expect(chipTexts()).toEqual(['Apple', 'Cherry'])
      const chips = getBySlot('combobox-chips')
      expect(getBySlot('combobox-anchor')).toContainElement(chips)
      expect(chips.nextElementSibling).toBe(screen.getByRole('combobox'))
    })

    it('removes a value with the button of its chip', async () => {
      const user = userEvent.setup()
      render(<FruitChips defaultValue={appleAndCherry} />)
      await user.click(screen.getByRole('button', { name: 'Remove Apple' }))
      expect(chipTexts()).toEqual(['Cherry'])
    })

    it('removes values with the keyboard', async () => {
      const user = userEvent.setup()
      render(<FruitChips defaultValue={fruits} />)
      await user.tab()
      await user.keyboard('{ArrowLeft}{ArrowLeft}{Delete}')
      expect(chipTexts()).toEqual(['Apple', 'Cherry'])
      expect(document.activeElement).toHaveTextContent('Cherry')
      await user.keyboard('{ArrowRight}{Backspace}')
      expect(chipTexts()).toEqual(['Apple'])
    })

    it('keeps the focused input while its chips come and go', () => {
      const { rerender } = render(
        <FruitChips defaultValue={appleAndCherry} input={{ children: undefined }} />,
      )
      const input = screen.getByRole('combobox')
      input.focus()
      rerender(<FruitChips defaultValue={appleAndCherry} />)
      expect(chipTexts()).toEqual(['Apple', 'Cherry'])
      expect(screen.getByRole('combobox')).toBe(input)
      expect(input).toHaveFocus()
      rerender(<FruitChips defaultValue={appleAndCherry} input={{ children: undefined }} />)
      expect(input).toHaveFocus()
    })

    it.each([
      ['nothing', undefined],
      ['an icon', <svg key="icon" aria-hidden="true" />],
    ])('keeps values that no chip shows on Backspace, with %s in the box', async (_, children) => {
      const user = userEvent.setup()
      const onValueChange = vi.fn()
      const onKeyDown = vi.fn()
      render(
        <FruitCombobox
          multiple
          defaultValue={appleAndCherry}
          onValueChange={onValueChange}
          input={{ onKeyDown, ...(children && { children }) }}
        />,
      )
      await user.click(screen.getByRole('combobox'))
      await user.keyboard('a{Backspace}{Backspace}')
      expect(onKeyDown).toHaveBeenCalledTimes(3)
      expect(screen.getByRole('combobox')).toHaveValue('')
      expect(onValueChange).not.toHaveBeenCalled()
    })

    it.each([
      ['an element', <em key="apple">Apple</em>, {}, 'Remove Apple'],
      ['a number', 7, {}, 'Remove 7'],
      ['several nodes', ['Apple', ' ', 7], {}, 'Remove Apple 7'],
      ['removeLabel', 'Apple', { removeLabel: 'Take out the apple' }, 'Take out the apple'],
    ])('names the remove button from %s', (_, children, props, name) => {
      render(
        <Combobox multiple defaultValue={['apple']}>
          <ComboboxInput>
            <ComboboxChips>
              <ComboboxChip {...props}>{children}</ComboboxChip>
            </ComboboxChips>
          </ComboboxInput>
        </Combobox>,
      )
      expect(screen.getByRole('button', { name })).toHaveAttribute(
        'data-slot',
        'combobox-chip-remove',
      )
    })
  })
})
