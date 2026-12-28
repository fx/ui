import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { type Plant, plantFields, plants } from './__tests__/story-plants'
import { DetailView } from './detail-view'
import { EmptyState } from './empty-state'
import { Page, PageSection } from './page'

const content = (
  <>
    <PageSection title="Care">
      <p className="text-sm">Water it twice a week and keep it out of the sun.</p>
    </PageSection>
    <PageSection title="Notes">
      <EmptyState title="No notes yet" />
    </PageSection>
  </>
)

const meta: Meta<typeof DetailView<Plant>> = {
  title: 'Patterns/DetailView',
  component: DetailView<Plant>,
  args: { item: plants[0], fields: plantFields.slice(1), children: content },
}

export default meta
type Story = StoryObj<typeof DetailView<Plant>>

/** A whole screen. The page shows the title, so the properties leave it out. */
export const InPage: Story = {
  parameters: { layout: 'fullscreen' },
  render: (args) => (
    <Page
      title="Fern"
      breadcrumbs={[{ label: 'Plants', href: '#plants' }]}
      actions={<Button variant="outline">Edit</Button>}
    >
      <DetailView {...args} />
    </Page>
  ),
}

/** The layout follows the space it has, not the window. */
export const InSheet: Story = {
  render: (args) => (
    <Sheet>
      <SheetTrigger render={<Button variant="outline" />}>Open plant</SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Fern</SheetTitle>
          <SheetDescription>In the north bed since March</SheetDescription>
        </SheetHeader>
        <DetailView {...args} />
      </SheetContent>
    </Sheet>
  ),
}

export const PropertiesOnly: Story = { args: { children: undefined } }

/** A property without a value has a dash. */
export const EmptyValue: Story = { args: { item: plants[2], children: undefined } }

export const Loading: Story = { args: { item: undefined, loading: true } }

export const Failed: Story = {
  args: { item: undefined, error: 'The garden did not answer.', onRetry: () => {} },
}

export const FailedReload: Story = {
  args: { error: 'The garden did not answer. This may be out of date.', onRetry: () => {} },
}

export const NotFound: Story = { args: { item: null } }
