import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '../select'

describe('Select', () => {
  it('renders a trigger button', () => {
    render(
      <Select>
        <SelectTrigger aria-label="Pick fruit">
          <SelectValue placeholder="Select a fruit" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="apple">Apple</SelectItem>
        </SelectContent>
      </Select>,
    )
    expect(screen.getByRole('combobox')).toBeInTheDocument()
  })

  it('has data-slot on trigger', () => {
    render(
      <Select>
        <SelectTrigger aria-label="Pick fruit">
          <SelectValue placeholder="Select a fruit" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="apple">Apple</SelectItem>
        </SelectContent>
      </Select>,
    )
    expect(screen.getByRole('combobox')).toHaveAttribute('data-slot', 'select-trigger')
  })

  it('applies default size classes to trigger', () => {
    render(
      <Select>
        <SelectTrigger aria-label="Pick fruit">
          <SelectValue placeholder="Select a fruit" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="apple">Apple</SelectItem>
        </SelectContent>
      </Select>,
    )
    expect(screen.getByRole('combobox')).toHaveClass('py-(--control-pad-md)', 'text-ui')
  })

  it('applies sm size classes to trigger', () => {
    render(
      <Select>
        <SelectTrigger aria-label="Pick fruit" size="sm">
          <SelectValue placeholder="Select a fruit" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="apple">Apple</SelectItem>
        </SelectContent>
      </Select>,
    )
    expect(screen.getByRole('combobox')).toHaveClass('py-(--control-pad-sm)', 'text-ui-sm')
  })

  it('merges custom className on trigger', () => {
    render(
      <Select>
        <SelectTrigger aria-label="Pick fruit" className="custom-class">
          <SelectValue placeholder="Select a fruit" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="apple">Apple</SelectItem>
        </SelectContent>
      </Select>,
    )
    expect(screen.getByRole('combobox').className).toContain('custom-class')
  })

  describe('SelectValue', () => {
    function renderSelect(defaultValue?: string) {
      render(
        <Select {...(defaultValue === undefined ? {} : { defaultValue })}>
          <SelectTrigger aria-label="Pick fruit">
            <SelectValue data-testid="value" placeholder="Select a fruit" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="apple">Apple</SelectItem>
          </SelectContent>
        </Select>,
      )
      return screen.getByTestId('value')
    }

    it('mutes the placeholder only', () => {
      const value = renderSelect()
      expect(value).toHaveTextContent('Select a fruit')
      expect(value).toHaveAttribute('data-placeholder')
      expect(value).toHaveClass('text-field-foreground', 'data-[placeholder]:text-field-muted')
      expect(value).not.toHaveClass('text-field-muted')
    })

    it('does not mark a default value as a placeholder', () => {
      const value = renderSelect('apple')
      expect(value).toHaveTextContent('apple')
      expect(value).not.toHaveAttribute('data-placeholder')
    })

    it('drops the placeholder state when the user chooses a value', async () => {
      const user = userEvent.setup()
      const value = renderSelect()
      await user.click(screen.getByRole('combobox', { name: 'Pick fruit' }))
      await user.click(await screen.findByRole('option', { name: 'Apple' }))
      expect(value).toHaveTextContent('apple')
      expect(value).not.toHaveAttribute('data-placeholder')
    })
  })

  describe('SelectTrigger render', () => {
    it('renders the given element instead of the default', () => {
      render(
        <Select>
          <SelectTrigger render={<button type="button" data-testid="custom-trigger" />}>
            Pick fruit
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="apple">Apple</SelectItem>
          </SelectContent>
        </Select>,
      )
      const btn = screen.getByTestId('custom-trigger')
      expect(btn).toBeInTheDocument()
      expect(btn.textContent).toBe('Pick fruit')
    })

    it('keeps data-slot', () => {
      render(
        <Select>
          <SelectTrigger render={<button type="button" data-testid="custom-trigger" />}>
            Pick fruit
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="apple">Apple</SelectItem>
          </SelectContent>
        </Select>,
      )
      const btn = screen.getByTestId('custom-trigger')
      expect(btn).toHaveAttribute('data-slot', 'select-trigger')
    })

    it('merges custom className', () => {
      render(
        <Select>
          <SelectTrigger
            className="custom-class"
            render={<button type="button" data-testid="custom-trigger" />}
          >
            Pick fruit
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="apple">Apple</SelectItem>
          </SelectContent>
        </Select>,
      )
      const btn = screen.getByTestId('custom-trigger')
      expect(btn.className).toContain('custom-class')
    })

    it('forwards ref to the given element', () => {
      const ref = createRef<HTMLButtonElement>()
      render(
        <Select>
          <SelectTrigger ref={ref} render={<button type="button" />}>
            Pick fruit
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="apple">Apple</SelectItem>
          </SelectContent>
        </Select>,
      )
      expect(ref.current).toBeInstanceOf(HTMLButtonElement)
    })
  })

  it('renders separator with data-slot', () => {
    render(<SelectSeparator data-testid="sep" />)
    expect(screen.getByTestId('sep')).toHaveAttribute('data-slot', 'select-separator')
  })

  it('renders group label', () => {
    render(
      <Select defaultValue="apple">
        <SelectTrigger aria-label="Pick fruit">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Fruits</SelectLabel>
            <SelectItem value="apple">Apple</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>,
    )
    expect(screen.getByRole('combobox')).toBeInTheDocument()
  })

  it('accepts position prop on SelectContent', () => {
    render(
      <Select>
        <SelectTrigger aria-label="Pick fruit">
          <SelectValue placeholder="Select a fruit" />
        </SelectTrigger>
        <SelectContent position="popper">
          <SelectItem value="apple">Apple</SelectItem>
        </SelectContent>
      </Select>,
    )
    expect(screen.getByRole('combobox')).toBeInTheDocument()
  })

  it('accepts item-aligned position prop on SelectContent', () => {
    render(
      <Select>
        <SelectTrigger aria-label="Pick fruit">
          <SelectValue placeholder="Select a fruit" />
        </SelectTrigger>
        <SelectContent position="item-aligned">
          <SelectItem value="apple">Apple</SelectItem>
        </SelectContent>
      </Select>,
    )
    expect(screen.getByRole('combobox')).toBeInTheDocument()
  })

  it('accepts side prop on SelectContent', () => {
    render(
      <Select>
        <SelectTrigger aria-label="Pick fruit">
          <SelectValue placeholder="Select a fruit" />
        </SelectTrigger>
        <SelectContent side="top">
          <SelectItem value="apple">Apple</SelectItem>
        </SelectContent>
      </Select>,
    )
    expect(screen.getByRole('combobox')).toBeInTheDocument()
  })

  it('accepts align prop on SelectContent', () => {
    render(
      <Select>
        <SelectTrigger aria-label="Pick fruit">
          <SelectValue placeholder="Select a fruit" />
        </SelectTrigger>
        <SelectContent align="start">
          <SelectItem value="apple">Apple</SelectItem>
        </SelectContent>
      </Select>,
    )
    expect(screen.getByRole('combobox')).toBeInTheDocument()
  })

  it('accepts SelectScrollUpButton and SelectScrollDownButton without error', () => {
    // Scroll arrows only render visibly when popup is scrollable;
    // this test verifies they integrate without runtime errors
    render(
      <Select defaultOpen>
        <SelectTrigger aria-label="Pick fruit">
          <SelectValue placeholder="Select a fruit" />
        </SelectTrigger>
        <SelectContent>
          <SelectScrollUpButton />
          <SelectItem value="apple">Apple</SelectItem>
          <SelectItem value="banana">Banana</SelectItem>
          <SelectScrollDownButton />
        </SelectContent>
      </Select>,
    )
    expect(screen.getByRole('combobox')).toBeInTheDocument()
    // Verify items render in the open popup
    expect(screen.getByText('Apple')).toBeInTheDocument()
    expect(screen.getByText('Banana')).toBeInTheDocument()
  })

  it('renders no inline style element, which a strict content security policy would block', async () => {
    const user = userEvent.setup()
    render(
      <Select>
        <SelectTrigger aria-label="Pick fruit">
          <SelectValue placeholder="Select a fruit" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="apple">Apple</SelectItem>
        </SelectContent>
      </Select>,
    )
    await user.click(screen.getByRole('combobox'))
    expect(await screen.findByRole('option', { name: 'Apple' })).toBeInTheDocument()
    expect(document.querySelector('style')).toBeNull()
  })
})
