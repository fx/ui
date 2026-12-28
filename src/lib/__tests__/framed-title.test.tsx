import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PageSection } from '@/components/patterns/page'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'

// jsdom has no layout. `tests/browser/frames.pw.ts` checks where the titles stand.
afterEach(() => vi.unstubAllGlobals())

describe('useFramedTitle', () => {
  it.each([
    [
      'a card',
      <Card key="card">
        <CardHeader>
          <CardTitle>Fern</CardTitle>
        </CardHeader>
      </Card>,
    ],
    ['a section', <PageSection key="section" title="Fern" />],
    [
      'a dialog',
      <Dialog key="dialog" defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Fern</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    ],
    [
      'a confirmation',
      <ConfirmDialog
        key="confirmation"
        open
        onOpenChange={() => {}}
        onConfirm={() => {}}
        title="Fern"
      />,
    ],
    [
      'a sheet with a frame above the title',
      <Sheet key="sheet" defaultOpen>
        <SheetContent side="bottom">
          <SheetTitle>Fern</SheetTitle>
        </SheetContent>
      </Sheet>,
    ],
  ])('marks the way from the frame to the title of %s', (_, element) => {
    render(element)
    const title = screen.getByText('Fern')
    expect(title).toHaveAttribute('data-frame-title')
    expect(title).not.toHaveAttribute('data-in-flow')
    let box = title.parentElement
    while (box?.matches('[data-frame-header], [data-frame-body]')) box = box.parentElement
    expect(box).toHaveAttribute('data-frame')
  })

  it('has no frame for a sheet at another side', () => {
    render(
      <Sheet defaultOpen>
        <SheetContent side="right">
          <SheetTitle>Fern</SheetTitle>
        </SheetContent>
      </Sheet>,
    )
    expect(screen.getByText('Fern').closest('[data-frame]')).toBeNull()
  })

  it('passes the element on to every kind of ref', () => {
    const object = createRef<HTMLDivElement>()
    const plain = vi.fn()
    const clean = vi.fn()
    const { unmount } = render(
      <Card>
        <CardTitle ref={object}>One</CardTitle>
        <CardTitle ref={(element) => plain(element)}>Two</CardTitle>
        <CardTitle ref={() => clean}>Three</CardTitle>
      </Card>,
    )
    expect(object.current).toBe(screen.getByText('One'))
    expect(plain).toHaveBeenLastCalledWith(screen.getByText('Two'))
    expect(clean).not.toHaveBeenCalled()
    unmount()
    expect(object.current).toBeNull()
    expect(plain).toHaveBeenLastCalledWith(null)
    expect(clean).toHaveBeenCalledOnce()
  })

  it('watches a title in a frame until it goes away', () => {
    const watched = new Set<Element>()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = (element: Element) => watched.add(element)
        disconnect = () => watched.clear()
      },
    )
    const { rerender, unmount } = render(<CardTitle>Alone</CardTitle>)
    expect(watched.size).toBe(0)
    rerender(
      <Card>
        <CardTitle>Fern</CardTitle>
      </Card>,
    )
    const title = screen.getByText('Fern')
    expect([...watched]).toEqual([title.closest('[data-slot=card]'), title])
    unmount()
    expect(watched.size).toBe(0)
  })
})
