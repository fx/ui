import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from './button'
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
} from './select'

const meta: Meta<typeof Select> = {
  title: 'Form/Select',
  component: Select,
}

export default meta
type Story = StoryObj<typeof Select>

export const Default: Story = {
  render: () => (
    <Select>
      <SelectTrigger className="w-48" aria-label="Select a fruit">
        <SelectValue>{(value: string | null) => value ?? 'Select a fruit'}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>Fruits</SelectLabel>
          <SelectItem value="apple">Apple</SelectItem>
          <SelectItem value="banana">Banana</SelectItem>
          <SelectItem value="cherry">Cherry</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  ),
}

export const PlaceholderAndValue: Story = {
  name: 'Placeholder and value',
  render: () => (
    <div className="flex flex-col gap-3">
      <Select>
        <SelectTrigger className="w-48" aria-label="Empty">
          <SelectValue placeholder="Select a fruit" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="apple">Apple</SelectItem>
        </SelectContent>
      </Select>
      <Select defaultValue="apple">
        <SelectTrigger className="w-48" aria-label="Chosen">
          <SelectValue placeholder="Select a fruit" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="apple">Apple</SelectItem>
        </SelectContent>
      </Select>
    </div>
  ),
}

export const ComposedTrigger: Story = {
  name: 'Trigger: Button',
  render: () => (
    <Select>
      <SelectTrigger
        className="w-48"
        aria-label="Select a fruit"
        render={<Button variant="outline" />}
      >
        <SelectValue placeholder="Select a fruit" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="banana">Banana</SelectItem>
        <SelectItem value="cherry">Cherry</SelectItem>
      </SelectContent>
    </Select>
  ),
}

export const PositionTop: Story = {
  name: 'Position: Top',
  render: () => (
    <div className="pt-48">
      <Select>
        <SelectTrigger className="w-48" aria-label="Select a fruit">
          <SelectValue>{(value: string | null) => value ?? 'Select a fruit'}</SelectValue>
        </SelectTrigger>
        <SelectContent side="top">
          <SelectGroup>
            <SelectLabel>Fruits</SelectLabel>
            <SelectItem value="apple">Apple</SelectItem>
            <SelectItem value="banana">Banana</SelectItem>
            <SelectItem value="cherry">Cherry</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  ),
}

export const AlignStart: Story = {
  name: 'Align: Start',
  render: () => (
    <div className="flex justify-center">
      <Select>
        <SelectTrigger className="w-48" aria-label="Select a fruit">
          <SelectValue>{(value: string | null) => value ?? 'Select a fruit'}</SelectValue>
        </SelectTrigger>
        <SelectContent align="start">
          <SelectGroup>
            <SelectLabel>Fruits</SelectLabel>
            <SelectItem value="apple">Apple</SelectItem>
            <SelectItem value="banana">Banana</SelectItem>
            <SelectItem value="cherry">Cherry</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  ),
}

export const ItemAligned: Story = {
  name: 'Position: Item-aligned',
  render: () => (
    <Select>
      <SelectTrigger className="w-48" aria-label="Select a fruit">
        <SelectValue>{(value: string | null) => value ?? 'Select a fruit'}</SelectValue>
      </SelectTrigger>
      <SelectContent position="item-aligned">
        <SelectGroup>
          <SelectLabel>Fruits</SelectLabel>
          <SelectItem value="apple">Apple</SelectItem>
          <SelectItem value="banana">Banana</SelectItem>
          <SelectItem value="cherry">Cherry</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  ),
}

export const WithScrollButtons: Story = {
  name: 'With Scroll Buttons',
  render: () => (
    <Select>
      <SelectTrigger className="w-48" aria-label="Select a timezone">
        <SelectValue>{(value: string | null) => value ?? 'Select a timezone'}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectScrollUpButton />
        <SelectGroup>
          <SelectLabel>Timezones</SelectLabel>
          <SelectItem value="utc-12">UTC-12:00</SelectItem>
          <SelectItem value="utc-11">UTC-11:00</SelectItem>
          <SelectItem value="utc-10">UTC-10:00</SelectItem>
          <SelectItem value="utc-9">UTC-09:00</SelectItem>
          <SelectItem value="utc-8">UTC-08:00 (PST)</SelectItem>
          <SelectItem value="utc-7">UTC-07:00 (MST)</SelectItem>
          <SelectItem value="utc-6">UTC-06:00 (CST)</SelectItem>
          <SelectItem value="utc-5">UTC-05:00 (EST)</SelectItem>
          <SelectItem value="utc-4">UTC-04:00</SelectItem>
          <SelectItem value="utc-3">UTC-03:00</SelectItem>
          <SelectItem value="utc-2">UTC-02:00</SelectItem>
          <SelectItem value="utc-1">UTC-01:00</SelectItem>
          <SelectItem value="utc">UTC+00:00</SelectItem>
          <SelectItem value="utc+1">UTC+01:00</SelectItem>
          <SelectItem value="utc+2">UTC+02:00</SelectItem>
          <SelectItem value="utc+3">UTC+03:00</SelectItem>
          <SelectItem value="utc+4">UTC+04:00</SelectItem>
          <SelectItem value="utc+5">UTC+05:00</SelectItem>
          <SelectItem value="utc+6">UTC+06:00</SelectItem>
          <SelectItem value="utc+7">UTC+07:00</SelectItem>
          <SelectItem value="utc+8">UTC+08:00</SelectItem>
          <SelectItem value="utc+9">UTC+09:00</SelectItem>
          <SelectItem value="utc+10">UTC+10:00</SelectItem>
          <SelectItem value="utc+11">UTC+11:00</SelectItem>
          <SelectItem value="utc+12">UTC+12:00</SelectItem>
        </SelectGroup>
        <SelectScrollDownButton />
      </SelectContent>
    </Select>
  ),
}

/** Trigger and list share one frame. */
export const Open: Story = {
  render: () => (
    <Select defaultOpen defaultValue="banana">
      <SelectTrigger className="w-48" aria-label="Fruit">
        <SelectValue>{(value: string) => value}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>Fruits</SelectLabel>
          <SelectItem value="apple">Apple</SelectItem>
          <SelectItem value="banana">Banana</SelectItem>
          <SelectItem value="cherry" disabled>
            Cherry
          </SelectItem>
        </SelectGroup>
        <SelectSeparator />
        <SelectItem value="other">Something else</SelectItem>
      </SelectContent>
    </Select>
  ),
}

/** Each option has a box, empty or checked. */
export const OpenMultiple: Story = {
  render: () => (
    <Select defaultOpen multiple defaultValue={['apple', 'cherry']}>
      <SelectTrigger className="w-48" size="sm" aria-label="Fruits">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="banana">Banana</SelectItem>
        <SelectItem value="cherry">Cherry</SelectItem>
      </SelectContent>
    </Select>
  ),
}

/** Long labels make the list wider than its trigger, and then wrap. */
export const OpenLongLabels: Story = {
  render: () => (
    <Select defaultOpen>
      <SelectTrigger className="w-32" aria-label="Place">
        <SelectValue placeholder="Choose a place in the house" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="balcony">Balcony</SelectItem>
        <SelectItem value="shelf">
          The shelf in the corner of the kitchen, next to the window that opens to the garden
        </SelectItem>
      </SelectContent>
    </Select>
  ),
}

/** A placement of the caller comes first. The list then stands apart, with a complete outline. */
export const OpenPlaced: Story = {
  render: () => (
    <div className="flex justify-center">
      <Select defaultOpen>
        <SelectTrigger className="w-32" aria-label="Fruit">
          <SelectValue placeholder="Fruit" />
        </SelectTrigger>
        <SelectContent side="bottom" align="center" className="w-56">
          <SelectItem value="apple">Apple</SelectItem>
          <SelectItem value="banana">Banana</SelectItem>
        </SelectContent>
      </Select>
    </div>
  ),
}
