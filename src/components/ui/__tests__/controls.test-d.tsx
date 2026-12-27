import type { Dispatch, SetStateAction } from 'react'
import { assertType, describe, it } from 'vitest'
import {
  CommandBlock,
  type CommandBlockProps,
  CopyButton,
  type CopyButtonProps,
  TextBlock,
  type TextBlockProps,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
  type ToggleGroupProps,
} from '@/index'

describe('control props', () => {
  it('accepts ordinary button props', () => {
    assertType(<CopyButton text="hello" disabled className="custom" />)
  })
  it('accepts a copy function', () => {
    assertType(<CopyButton text="hello" copy={(text) => console.log(text)} />)
    assertType(<CommandBlock commands={['echo hello']} copy={async () => {}} />)
    assertType(<TextBlock text="hello" copy={async () => {}} />)
    // @ts-expect-error the function takes the text
    assertType(<CopyButton text="hello" copy={(text: number) => text} />)
  })
  it('owns the content of each control', () => {
    assertType(<CommandBlock commands={['echo hello']} className="custom" />)
    assertType(<TextBlock text="hello" label="Greeting" className="custom" />)
    // @ts-expect-error CopyButton owns its icon
    assertType(<CopyButton text="hello">Other content</CopyButton>)
    // @ts-expect-error CommandBlock renders its commands as children
    assertType(<CommandBlock commands={['echo hello']}>Other content</CommandBlock>)
    // @ts-expect-error TextBlock renders its text as a child
    assertType(<TextBlock text="hello">Other content</TextBlock>)
    // @ts-expect-error TextBlock needs its text
    assertType(<TextBlock />)
    assertType<CommandBlockProps>({
      commands: [],
      // @ts-expect-error CommandBlock renders its commands as children
      dangerouslySetInnerHTML: { __html: 'Other content' },
    })
    assertType<TextBlockProps>({
      text: 'hello',
      // @ts-expect-error TextBlock renders its text as a child
      dangerouslySetInnerHTML: { __html: 'Other content' },
    })
    assertType<CopyButtonProps>({
      text: 'hello',
      // @ts-expect-error CopyButton renders its icon as a child
      dangerouslySetInnerHTML: { __html: 'Other content' },
    })
  })
  it('rejects polymorphic rendering props', () => {
    // @ts-expect-error CopyButton owns its interactive element
    assertType(<CopyButton text="hello" render={<a href="/">Link</a>} />)
  })
})

describe('ToggleGroup values', () => {
  type Alignment = 'left' | 'right'
  const value = [] as Alignment[]
  const setValue = (() => {}) as Dispatch<SetStateAction<Alignment[]>>

  it('keeps the type of the values', () => {
    assertType(<ToggleGroup value={value} onValueChange={setValue} />)
    assertType<ToggleGroupProps<Alignment>>({ value, onValueChange: setValue })
    // @ts-expect-error the setter does not take every string
    assertType(<ToggleGroup value={[] as string[]} onValueChange={setValue} />)
  })
  it('defaults to strings', () => {
    assertType<ToggleGroupProps>({
      defaultValue: ['left'],
      onValueChange: (next: string[]) => next,
    })
    // @ts-expect-error the value is always an array
    assertType(<ToggleGroup defaultValue="left" />)
  })
})

describe('class names', () => {
  it('accepts strings and functions of the state', () => {
    assertType(<Toggle className="custom" />)
    assertType(<Toggle className={({ pressed }) => (pressed ? 'custom' : undefined)} />)
    assertType(<ToggleGroup className={({ multiple }) => (multiple ? 'custom' : undefined)} />)
    assertType(
      <ToggleGroupItem
        value="left"
        className={({ pressed }) => (pressed ? 'custom' : undefined)}
      />,
    )
    // @ts-expect-error a toggle has no such state
    assertType(<Toggle className={({ checked }) => (checked ? 'custom' : undefined)} />)
    // @ts-expect-error the function returns a class name
    assertType(<Toggle className={({ pressed }) => pressed} />)
  })
})
