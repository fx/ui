import { Button, Page, PageSection } from '@fx/ui'
import { useState } from 'react'

export default function PlantingPage() {
  const [reviewed, setReviewed] = useState(false)
  return (
    <Page
      render={<div />}
      title="Spring planting"
      description="Prepare the beds before the first delivery."
      actions={
        <Button
          variant={reviewed ? 'default' : 'outline'}
          aria-pressed={reviewed}
          onClick={() => setReviewed(!reviewed)}
        >
          Reviewed
        </Button>
      }
    >
      <PageSection title="This week" description="Start with the work that needs dry weather.">
        <ul className="list-disc ps-5">
          <li>Weed the north bed.</li>
          <li>Check the greenhouse vents.</li>
        </ul>
      </PageSection>
      <PageSection title="Delivery">
        <p>The herb seedlings arrive on Friday morning.</p>
      </PageSection>
    </Page>
  )
}
