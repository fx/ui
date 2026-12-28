import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ToggleGroup, ToggleGroupItem, type ToggleGroupProps } from '../toggle-group'

function renderGroup(props: ToggleGroupProps = {}) {
  return render(
    <ToggleGroup {...props}>
      <ToggleGroupItem value="a">A</ToggleGroupItem>
      <ToggleGroupItem value="b">B</ToggleGroupItem>
      <ToggleGroupItem value="c">C</ToggleGroupItem>
    </ToggleGroup>,
  )
}

const item = (name: string) => screen.getByRole('button', { name })
const pressed = () =>
  screen
    .getAllByRole('button')
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => button.textContent)

describe('ToggleGroup', () => {
  it('renders a group with items and data-slots', () => {
    renderGroup()
    expect(screen.getByRole('group')).toHaveAttribute('data-slot', 'toggle-group')
    expect(screen.getAllByRole('button')).toHaveLength(3)
    expect(item('A')).toHaveAttribute('data-slot', 'toggle-group-item')
  })

  it('merges className and forwards refs', () => {
    const group = createRef<HTMLDivElement>()
    const button = createRef<HTMLButtonElement>()
    render(
      <ToggleGroup ref={group} className="gap-0 custom-group">
        <ToggleGroupItem ref={button} value="a" className="custom-item">
          A
        </ToggleGroupItem>
      </ToggleGroup>,
    )
    expect(group.current).toBe(screen.getByRole('group'))
    expect(group.current).toHaveClass('custom-group', 'gap-0')
    expect(group.current).not.toHaveClass('gap-1')
    expect(button.current).toBe(item('A'))
    expect(button.current).toHaveClass('custom-item')
  })

  describe('value', () => {
    it('presses one item at a time and can release it', async () => {
      const user = userEvent.setup()
      const onValueChange = vi.fn()
      renderGroup({ defaultValue: ['a'], onValueChange })
      expect(pressed()).toEqual(['A'])
      await user.click(item('B'))
      expect(onValueChange).toHaveBeenLastCalledWith(['b'], expect.anything())
      expect(pressed()).toEqual(['B'])
      expect(item('B')).toHaveAttribute('data-pressed')
      expect(item('A')).not.toHaveAttribute('data-pressed')
      await user.click(item('B'))
      expect(onValueChange).toHaveBeenLastCalledWith([], expect.anything())
      expect(pressed()).toEqual([])
    })

    it('presses several items with multiple', async () => {
      const user = userEvent.setup()
      const onValueChange = vi.fn()
      renderGroup({ multiple: true, defaultValue: ['a'], onValueChange })
      await user.click(item('B'))
      expect(onValueChange).toHaveBeenLastCalledWith(['a', 'b'], expect.anything())
      expect(pressed()).toEqual(['A', 'B'])
      await user.click(item('A'))
      expect(onValueChange).toHaveBeenLastCalledWith(['b'], expect.anything())
      expect(pressed()).toEqual(['B'])
    })

    it('follows a controlled value', async () => {
      const user = userEvent.setup()
      const { rerender } = render(
        <ToggleGroup value={['a']}>
          <ToggleGroupItem value="a">A</ToggleGroupItem>
          <ToggleGroupItem value="b">B</ToggleGroupItem>
        </ToggleGroup>,
      )
      await user.click(item('B'))
      expect(pressed()).toEqual(['A'])
      rerender(
        <ToggleGroup value={['b']}>
          <ToggleGroupItem value="a">A</ToggleGroupItem>
          <ToggleGroupItem value="b">B</ToggleGroupItem>
        </ToggleGroup>,
      )
      expect(pressed()).toEqual(['B'])
    })

    it('does not change while disabled', async () => {
      const user = userEvent.setup()
      const onValueChange = vi.fn()
      renderGroup({ disabled: true, onValueChange })
      expect(item('A')).toBeDisabled()
      await user.click(item('A'))
      expect(onValueChange).not.toHaveBeenCalled()
    })
  })

  describe('keyboard', () => {
    it('is one tab stop and moves with the arrow keys, around the ends', async () => {
      const user = userEvent.setup()
      renderGroup()
      await user.tab()
      expect(item('A')).toHaveFocus()
      await user.keyboard('{ArrowRight}')
      expect(item('B')).toHaveFocus()
      await user.keyboard('{End}{ArrowRight}')
      expect(item('A')).toHaveFocus()
      await user.keyboard('{ArrowLeft}')
      expect(item('C')).toHaveFocus()
      expect(pressed()).toEqual([])
      await user.keyboard(' ')
      expect(pressed()).toEqual(['C'])
      await user.tab()
      expect(document.body).toHaveFocus()
    })

    it('stops at the end without loopFocus', async () => {
      const user = userEvent.setup()
      renderGroup({ loopFocus: false })
      await user.tab()
      await user.keyboard('{End}{ArrowRight}')
      expect(item('C')).toHaveFocus()
    })

    it('moves with the vertical arrow keys in a vertical group', async () => {
      const user = userEvent.setup()
      renderGroup({ orientation: 'vertical' })
      expect(screen.getByRole('group')).toHaveAttribute('data-orientation', 'vertical')
      await user.tab()
      await user.keyboard('{ArrowRight}')
      expect(item('A')).toHaveFocus()
      await user.keyboard('{ArrowDown}')
      expect(item('B')).toHaveFocus()
    })
  })

  it('passes variant and size to its items, which can override them', () => {
    render(
      <ToggleGroup variant="outline" size="sm">
        <ToggleGroupItem value="a">A</ToggleGroupItem>
        <ToggleGroupItem value="b" variant="default" size="lg">
          B
        </ToggleGroupItem>
      </ToggleGroup>,
    )
    expect(item('A')).toHaveClass('border', 'px-1.5')
    expect(item('B')).toHaveClass('py-(--control-pad-lg)')
    expect(item('B')).not.toHaveClass('border-input')
  })
})
