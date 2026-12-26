import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '@/components/ui/button'
import { type Plant, plantFields, plants } from './__tests__/story-plants'
import { EmptyState } from './empty-state'
import { Page, PageSection } from './page'
import { ResourceList } from './resource-list'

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
  args: { title: 'Garden', navigation: views, children: <EmptyState title="Nothing here yet" /> },
}

/** The links to the areas of the app stay the same on every page. */
export const WithAreas: Story = {
  args: {
    ...Default.args,
    areas: [
      { label: 'Garden', href: '#garden', current: true },
      { label: 'Tools', href: '#tools' },
      { label: 'Harvest', href: '#harvest' },
    ],
    breadcrumbs: [{ label: 'Plants', href: '#plants' }],
    navigation: [
      { label: 'Overview', href: '#fern', current: true },
      { label: 'Photos', href: '#fern/photos' },
      { label: 'History', href: '#fern/history' },
    ],
  },
}

/** A whole screen: the frame and a list, with a link to every plant. */
export const ListScreen: Story = {
  args: {
    title: 'Plants',
    description: 'Everything that grows in the garden',
    navigation: views,
    actions: <Button>New plant</Button>,
    children: (
      <ResourceList<Plant>
        label="plants"
        items={plants}
        fields={plantFields}
        itemHref={({ id }) => `#plants/${id}`}
      />
    ),
  },
}
