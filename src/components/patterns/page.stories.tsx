import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { EmptyState } from './empty-state'
import { Page, PageSection } from './page'

const meta: Meta<typeof Page> = {
  title: 'Patterns/Page',
  component: Page,
  parameters: { layout: 'fullscreen' },
}

export default meta
type Story = StoryObj<typeof Page>

const views = [
  { label: 'Plants', href: '#plants', current: true },
  { label: 'Beds', href: '#beds' },
  { label: 'Calendar', href: '#calendar' },
]

export const Default: Story = {
  args: {
    title: 'Fern',
    description: 'In the north bed since March',
    breadcrumbs: [
      { label: 'Garden', href: '#garden' },
      { label: 'Plants', href: '#plants' },
    ],
    actions: (
      <>
        <Button variant="outline">Move</Button>
        <Button>Add note</Button>
      </>
    ),
    children: (
      <>
        <PageSection title="Care">
          <p className="text-sm">Water it twice a week and keep it out of the sun.</p>
        </PageSection>
        <PageSection
          title="Notes"
          description="The latest first"
          actions={
            <Button variant="outline" size="xs">
              Add
            </Button>
          }
        >
          <EmptyState title="No notes yet" />
        </PageSection>
      </>
    ),
  },
}

export const Narrow: Story = { args: { ...Default.args, width: 'narrow' } }

export const WithNavigation: Story = {
  args: {
    title: 'Plants',
    description: 'Everything that grows in the garden',
    navigation: views,
    actions: <Button>New plant</Button>,
    children: (
      <Table aria-label="plants">
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Name</TableHead>
            <TableHead scope="col">Bed</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>Fern</TableCell>
            <TableCell>North</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Lavender</TableCell>
            <TableCell>South</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    ),
  },
}
