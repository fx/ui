import type { Meta, StoryObj } from '@storybook/react-vite'
import type * as React from 'react'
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
} from './combobox'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from './dialog'

interface Item {
  label: string
  value: string
}

const fruits: Item[] = [
  { label: 'Apple', value: 'apple' },
  { label: 'Banana', value: 'banana' },
  { label: 'Blueberry', value: 'blueberry' },
  { label: 'Cherry', value: 'cherry' },
  { label: 'Grape', value: 'grape' },
  { label: 'Lemon', value: 'lemon' },
  { label: 'Orange', value: 'orange' },
  { label: 'Peach', value: 'peach' },
  { label: 'Pear', value: 'pear' },
  { label: 'Strawberry', value: 'strawberry' },
]

const allProduce: Item[] = [
  { label: 'Apple', value: 'apple' },
  { label: 'Banana', value: 'banana' },
  { label: 'Cherry', value: 'cherry' },
  { label: 'Carrot', value: 'carrot' },
  { label: 'Lettuce', value: 'lettuce' },
  { label: 'Tomato', value: 'tomato' },
]

const produceGroups = [
  {
    label: 'Fruits',
    items: ['apple', 'banana', 'cherry'],
  },
  {
    label: 'Vegetables',
    items: ['carrot', 'lettuce', 'tomato'],
  },
]

const meta: Meta<typeof Combobox> = {
  title: 'Form/Combobox',
  component: Combobox,
}

export default meta
type Story = StoryObj<typeof Combobox>

// ---------------------------------------------------------------------------
// Playground — interactive story with controls
// ---------------------------------------------------------------------------

export const Playground: Story = {
  argTypes: {
    variant: { control: 'select', options: ['default', 'dropdown'] },
    size: { control: 'select', options: ['default', 'xs'] },
    disabled: { control: 'boolean' },
    multiple: { control: 'boolean' },
  },
  args: {
    variant: 'default',
    size: 'default',
    disabled: false,
    multiple: false,
  },
  render: (args) => {
    const { variant, size, disabled, multiple } = args as {
      variant: 'default' | 'dropdown'
      size: 'default' | 'xs'
      disabled: boolean
      multiple: boolean
    }
    const isDropdown = variant === 'dropdown'

    return (
      <div className={isDropdown ? 'flex items-center gap-2' : 'w-64'}>
        {isDropdown && (
          <span
            className={
              size === 'xs' ? 'text-xs text-muted-foreground' : 'text-sm text-muted-foreground'
            }
          >
            Fruit:
          </span>
        )}
        <Combobox
          items={fruits}
          variant={variant}
          size={size}
          disabled={disabled}
          multiple={multiple}
        >
          <ComboboxInput placeholder={isDropdown ? 'Select fruit...' : 'Search fruits...'}>
            {multiple && !isDropdown && (
              <ComboboxChips>
                {(value: unknown) => {
                  const item = value as Item
                  return <ComboboxChip key={item.value}>{item.label}</ComboboxChip>
                }}
              </ComboboxChips>
            )}
          </ComboboxInput>
          <ComboboxContent>
            {isDropdown && <ComboboxSearch placeholder="Search..." />}
            <ComboboxEmpty />
            <ComboboxList>
              {(item: Item) => (
                <ComboboxItem key={item.value} value={item}>
                  {item.label}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>
    )
  },
}

// ---------------------------------------------------------------------------
// AllVariants — all 4 variant/size combinations
// ---------------------------------------------------------------------------

export const AllVariants: Story = {
  render: () => (
    <div className="grid grid-cols-2 gap-8">
      <div>
        <p className="mb-2 text-sm font-medium text-muted-foreground">Default / Default</p>
        <div className="w-64">
          <Combobox items={fruits}>
            <ComboboxInput placeholder="Search fruits..." />
            <ComboboxContent>
              <ComboboxEmpty />
              <ComboboxList>
                {(item: Item) => (
                  <ComboboxItem key={item.value} value={item}>
                    {item.label}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-muted-foreground">Default / xs</p>
        <div className="w-56">
          <Combobox items={fruits} size="xs">
            <ComboboxInput placeholder="Search fruits..." />
            <ComboboxContent>
              <ComboboxEmpty />
              <ComboboxList>
                {(item: Item) => (
                  <ComboboxItem key={item.value} value={item}>
                    {item.label}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-muted-foreground">Dropdown / Default</p>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Fruit:</span>
          <Combobox items={fruits} variant="dropdown">
            <ComboboxInput placeholder="Select fruit..." />
            <ComboboxContent>
              <ComboboxSearch placeholder="Search..." />
              <ComboboxEmpty />
              <ComboboxList>
                {(item: Item) => (
                  <ComboboxItem key={item.value} value={item}>
                    {item.label}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-muted-foreground">Dropdown / xs</p>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Fruit:</span>
          <Combobox items={fruits} variant="dropdown" size="xs">
            <ComboboxInput placeholder="Select fruit..." />
            <ComboboxContent>
              <ComboboxSearch placeholder="Search..." />
              <ComboboxEmpty />
              <ComboboxList>
                {(item: Item) => (
                  <ComboboxItem key={item.value} value={item}>
                    {item.label}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      </div>
    </div>
  ),
}

// ---------------------------------------------------------------------------
// MultiSelect — demonstrates multi-select in both variants and sizes
// ---------------------------------------------------------------------------

export const MultiSelect: Story = {
  render: () => (
    <div className="space-y-8">
      <div>
        <p className="mb-2 text-sm font-medium text-muted-foreground">
          Default variant with chips (default size)
        </p>
        <div className="w-80">
          <Combobox items={fruits} multiple>
            <ComboboxInput placeholder="Search fruits...">
              <ComboboxChips>
                {(value: unknown) => {
                  const item = value as Item
                  return <ComboboxChip key={item.value}>{item.label}</ComboboxChip>
                }}
              </ComboboxChips>
            </ComboboxInput>
            <ComboboxContent>
              <ComboboxEmpty />
              <ComboboxList>
                {(item: Item) => (
                  <ComboboxItem key={item.value} value={item}>
                    {item.label}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-muted-foreground">
          Default variant with chips (xs size)
        </p>
        <div className="w-72">
          <Combobox items={fruits} multiple size="xs">
            <ComboboxInput placeholder="Search fruits...">
              <ComboboxChips>
                {(value: unknown) => {
                  const item = value as Item
                  return <ComboboxChip key={item.value}>{item.label}</ComboboxChip>
                }}
              </ComboboxChips>
            </ComboboxInput>
            <ComboboxContent>
              <ComboboxEmpty />
              <ComboboxList>
                {(item: Item) => (
                  <ComboboxItem key={item.value} value={item}>
                    {item.label}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-muted-foreground">
          Dropdown variant with comma-separated display (default size)
        </p>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Fruits:</span>
          <Combobox items={fruits} variant="dropdown" multiple>
            <ComboboxInput placeholder="Select fruits..." />
            <ComboboxContent>
              <ComboboxSearch placeholder="Search..." />
              <ComboboxEmpty />
              <ComboboxList>
                {(item: Item) => (
                  <ComboboxItem key={item.value} value={item}>
                    {item.label}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-muted-foreground">
          Dropdown variant with comma-separated display (xs size)
        </p>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Fruits:</span>
          <Combobox items={fruits} variant="dropdown" size="xs" multiple>
            <ComboboxInput placeholder="Select fruits..." />
            <ComboboxContent>
              <ComboboxSearch placeholder="Search..." />
              <ComboboxEmpty />
              <ComboboxList>
                {(item: Item) => (
                  <ComboboxItem key={item.value} value={item}>
                    {item.label}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-muted-foreground">
          Default variant with max-width constraint
        </p>
        <div className="max-w-48">
          <Combobox
            items={fruits}
            multiple
            defaultValue={[
              { label: 'Apple', value: 'apple' },
              { label: 'Blueberry', value: 'blueberry' },
              { label: 'Cherry', value: 'cherry' },
            ]}
          >
            <ComboboxInput placeholder="Search fruits...">
              <ComboboxChips>
                {(value: unknown) => {
                  const item = value as Item
                  return <ComboboxChip key={item.value}>{item.label}</ComboboxChip>
                }}
              </ComboboxChips>
            </ComboboxInput>
            <ComboboxContent>
              <ComboboxEmpty />
              <ComboboxList>
                {(item: Item) => (
                  <ComboboxItem key={item.value} value={item}>
                    {item.label}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-muted-foreground">
          Dropdown variant with max-width constraint (ellipsis)
        </p>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Fruits:</span>
          <Combobox
            items={fruits}
            variant="dropdown"
            multiple
            defaultValue={[
              { label: 'Apple', value: 'apple' },
              { label: 'Blueberry', value: 'blueberry' },
              { label: 'Cherry', value: 'cherry' },
              { label: 'Grape', value: 'grape' },
            ]}
          >
            <ComboboxInput placeholder="Select fruits..." className="max-w-40" />
            <ComboboxContent>
              <ComboboxSearch placeholder="Search..." />
              <ComboboxEmpty />
              <ComboboxList>
                {(item: Item) => (
                  <ComboboxItem key={item.value} value={item}>
                    {item.label}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      </div>
    </div>
  ),
}

// ---------------------------------------------------------------------------
// WithGroups — grouped items (Fruits / Vegetables)
// ---------------------------------------------------------------------------

export const WithGroups: Story = {
  render: () => (
    <div className="w-64">
      <Combobox items={allProduce}>
        <ComboboxInput placeholder="Search produce..." />
        <ComboboxContent>
          <ComboboxEmpty />
          {produceGroups.map((group) => (
            <ComboboxGroup key={group.label}>
              <ComboboxLabel>{group.label}</ComboboxLabel>
              <ComboboxList>
                {(item: Item) =>
                  group.items.includes(item.value) ? (
                    <ComboboxItem key={item.value} value={item}>
                      {item.label}
                    </ComboboxItem>
                  ) : null
                }
              </ComboboxList>
            </ComboboxGroup>
          ))}
        </ComboboxContent>
      </Combobox>
    </div>
  ),
}

// The rendered Button keeps the trigger's own icon and position.
export const DisabledAndInvalid: Story = {
  render: () => (
    <div className="flex w-80 flex-col items-start gap-6">
      <Combobox items={fruits} disabled>
        <ComboboxInput aria-label="Disabled" placeholder="Search fruits..." className="w-full" />
      </Combobox>
      <Combobox items={fruits} multiple disabled defaultValue={fruits.slice(0, 2)}>
        <ComboboxInput aria-label="Disabled with chips" className="w-full">
          <ComboboxChips>
            {(value: unknown) => {
              const item = value as Item
              return <ComboboxChip key={item.value}>{item.label}</ComboboxChip>
            }}
          </ComboboxChips>
        </ComboboxInput>
      </Combobox>
      <Combobox items={fruits} multiple defaultValue={fruits.slice(0, 2)}>
        <ComboboxInput aria-label="Disabled input with chips" disabled className="w-full">
          <ComboboxChips>
            {(value: unknown) => {
              const item = value as Item
              return <ComboboxChip key={item.value}>{item.label}</ComboboxChip>
            }}
          </ComboboxChips>
        </ComboboxInput>
      </Combobox>
      <Combobox items={fruits} variant="dropdown" disabled>
        <ComboboxInput aria-label="Disabled dropdown" placeholder="Select fruit..." />
      </Combobox>
      <Combobox items={fruits}>
        <ComboboxInput
          aria-label="Invalid"
          aria-invalid
          placeholder="Search fruits..."
          className="w-full"
        />
        <ComboboxContent>
          <ComboboxEmpty />
          <ComboboxList>
            {(item: Item) => (
              <ComboboxItem key={item.value} value={item}>
                {item.label}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  ),
}

export const InDialog: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger>Choose fruit</DialogTrigger>
      <DialogContent>
        <DialogTitle>Choose fruit</DialogTitle>
        <label htmlFor="dialog-fruit">Fruit</label>
        <Combobox items={fruits}>
          <ComboboxInput id="dialog-fruit" placeholder="Search fruits..." />
          <ComboboxContent portal={false}>
            <ComboboxEmpty />
            <ComboboxList>
              {(item: Item) => (
                <ComboboxItem key={item.value} value={item}>
                  {item.label}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </DialogContent>
    </Dialog>
  ),
}

// ---------------------------------------------------------------------------
// Open lists
// ---------------------------------------------------------------------------

const fruitOptions = (search?: React.ReactNode) => (
  <ComboboxContent>
    {search}
    <ComboboxEmpty />
    <ComboboxList>
      {(item: Item) => (
        <ComboboxItem key={item.value} value={item}>
          {item.label}
        </ComboboxItem>
      )}
    </ComboboxList>
  </ComboboxContent>
)

const fruitChips = (
  <ComboboxChips>
    {(value: unknown) => {
      const item = value as Item
      return <ComboboxChip key={item.value}>{item.label}</ComboboxChip>
    }}
  </ComboboxChips>
)

const some = fruits.slice(0, 4)

/** The box and its list share one frame. */
export const Open: Story = {
  render: () => (
    <div className="w-64">
      <Combobox items={some} defaultOpen defaultValue={some[1]}>
        <ComboboxInput aria-label="Fruit" />
        {fruitOptions()}
      </Combobox>
    </div>
  ),
}

/** Each option has a box, empty or checked. */
export const OpenMultiple: Story = {
  render: () => (
    <div className="w-64">
      <Combobox items={some} multiple defaultOpen defaultValue={some.slice(0, 3)}>
        <ComboboxInput aria-label="Fruits">{fruitChips}</ComboboxInput>
        {fruitOptions()}
      </Combobox>
    </div>
  ),
}

/** The search field stays in view while the options scroll. */
export const OpenDropdown: Story = {
  render: () => (
    <Combobox items={fruits} variant="dropdown" defaultOpen defaultValue={fruits[0]}>
      <ComboboxInput aria-label="Fruit" className="w-56" />
      {fruitOptions(<ComboboxSearch placeholder="Search..." />)}
    </Combobox>
  ),
}

export const OpenDropdownMultiple: Story = {
  name: 'Open Dropdown Multiple (xs)',
  render: () => (
    <Combobox
      items={some}
      variant="dropdown"
      size="xs"
      multiple
      defaultOpen
      defaultValue={some.slice(0, 2)}
    >
      <ComboboxInput aria-label="Fruits" />
      {fruitOptions(<ComboboxSearch placeholder="Search..." />)}
    </Combobox>
  ),
}

export const OpenLongLabels: Story = {
  render: () => (
    <div className="w-40">
      <Combobox
        items={[
          { label: 'Fern', value: 'fern' },
          {
            label: 'A climbing rose that flowers twice a year if someone cuts it in summer',
            value: 'rose',
          },
        ]}
        defaultOpen
      >
        <ComboboxInput aria-label="Plant" placeholder="Plant" />
        {fruitOptions()}
      </Combobox>
    </div>
  ),
}

export const OpenInvalid: Story = {
  render: () => (
    <div className="w-64">
      <Combobox items={some} defaultOpen>
        <ComboboxInput aria-label="Fruit" aria-invalid placeholder="Choose a fruit" />
        {fruitOptions()}
      </Combobox>
    </div>
  ),
}
