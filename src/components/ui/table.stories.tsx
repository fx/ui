import type { Meta, StoryObj } from '@storybook/react-vite'
import { Leaf, Pencil } from 'lucide-react'
import { Badge } from './badge'
import { Button } from './button'
import { Checkbox } from './checkbox'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './collapsible'
import { Skeleton } from './skeleton'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from './table'
import { TextLink } from './text-link'

const meta: Meta<typeof Table> = {
  title: 'Container/Table',
  component: Table,
}

export default meta
type Story = StoryObj<typeof Table>

const plants = [
  { name: 'Fern', bed: 'North', height: 45 },
  { name: 'Moss', bed: 'North', height: 3 },
  { name: 'Lavender', bed: 'South', height: 60 },
]

const head = (
  <TableHeader>
    <TableRow className="hover:bg-transparent">
      <TableHead>Name</TableHead>
      <TableHead>Bed</TableHead>
      <TableHead className="text-right">Height (cm)</TableHead>
    </TableRow>
  </TableHeader>
)

export const Default: Story = {
  render: () => (
    <Table>
      <TableCaption>Plants in both beds</TableCaption>
      {head}
      <TableBody>
        {plants.map(({ name, bed, height }) => (
          <TableRow key={name}>
            <TableCell>{name}</TableCell>
            <TableCell>{bed}</TableCell>
            <TableCell className="text-right tabular-nums">{height}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={2}>Total</TableCell>
          <TableCell className="text-right tabular-nums">108</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  ),
}

/** `aria-selected` or `data-state="selected"` on a row. What is in the row stays readable. */
export const Selected: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>
            <span className="sr-only">Chosen</span>
          </TableHead>
          <TableHead>Name</TableHead>
          <TableHead>Note</TableHead>
          <TableHead>State</TableHead>
          <TableHead>
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {plants.map(({ name, bed }, index) => (
          <TableRow key={name} data-state={index > 0 ? 'selected' : undefined}>
            <TableCell>
              <Checkbox aria-label={`Choose ${name}`} defaultChecked={index > 0} />
            </TableCell>
            <TableCell>
              <Leaf aria-hidden="true" className="me-1.5 inline size-4 align-[-0.1875em]" />
              <TextLink href="#plant">{name}</TextLink>
            </TableCell>
            <TableCell className="text-muted-foreground">{bed} bed</TableCell>
            <TableCell>
              <Badge variant={index === 1 ? 'warning' : 'success'}>
                {index === 1 ? 'Dry' : 'Growing'}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              <Button variant="ghost" size="icon-xs" aria-label={`Edit ${name}`}>
                <Pencil />
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
}

/** `aria-current` on the row of what the page shows. */
export const Current: Story = {
  render: () => (
    <Table>
      {head}
      <TableBody>
        {plants.map(({ name, bed, height }, index) => (
          <TableRow key={name} aria-current={index === 1 ? 'page' : undefined}>
            <TableCell>
              <TextLink href="#plant">{name}</TextLink>
            </TableCell>
            <TableCell>{bed}</TableCell>
            <TableCell className="text-right tabular-nums">{height}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
}

/** The content opens in the row, below its button. */
export const WithDisclosure: Story = {
  render: () => (
    <Table>
      {head}
      <TableBody>
        {plants.map(({ name, bed, height }, index) => (
          <TableRow key={name}>
            <TableCell className="whitespace-normal">
              <Collapsible defaultOpen={index === 0}>
                <CollapsibleTrigger render={<Button variant="ghost" size="xs" className="-ms-2" />}>
                  {name}
                </CollapsibleTrigger>
                <CollapsibleContent className="text-muted-foreground">
                  Water it every other day, and keep it out of the sun in the afternoon.
                </CollapsibleContent>
              </Collapsible>
            </TableCell>
            <TableCell>{bed}</TableCell>
            <TableCell className="text-right tabular-nums">{height}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
}

/** Wide content scrolls. A cell with `whitespace-normal` wraps instead. */
export const LongContent: Story = {
  render: () => (
    <Table>
      {head}
      <TableBody>
        <TableRow>
          <TableCell className="min-w-48 whitespace-normal">
            Climbing rose that a neighbour gave us, on the fence beside the old shed
          </TableCell>
          <TableCell>Behind the shed, between the compost and the rain barrel</TableCell>
          <TableCell className="text-right tabular-nums">210</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
}

export const Empty: Story = {
  render: () => (
    <Table>
      {head}
      <TableBody>
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={3} className="text-muted-foreground">
            No plants yet
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
}

export const Loading: Story = {
  render: () => (
    <Table aria-busy="true">
      {head}
      <TableBody>
        {['w-24', 'w-32', 'w-20'].map((width) => (
          <TableRow key={width}>
            {['name', 'bed', 'height'].map((column) => (
              <TableCell key={column}>
                <Skeleton className={`my-px h-4 ${width}`} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
}
