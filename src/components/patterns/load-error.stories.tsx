import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { LoadError } from './load-error'
import { PageSection } from './page'

const meta: Meta<typeof LoadError> = {
  title: 'Patterns/LoadError',
  component: LoadError,
}

export default meta
type Story = StoryObj<typeof LoadError>

export const Default: Story = { args: { error: 'The weather could not be loaded.' } }

export const WithRetry: Story = {
  args: { error: 'The weather could not be loaded.', onRetry: () => {} },
}

function WeatherSection() {
  const [failed, setFailed] = useState(true)
  return (
    <PageSection
      title="Weather"
      actions={
        <Button variant="outline" size="sm" onClick={() => setFailed(true)}>
          Fail again
        </Button>
      }
    >
      <LoadError
        error={failed && 'The weather could not be loaded.'}
        onRetry={() => setFailed(false)}
      />
      {!failed && <p className="text-sm">Light rain until noon</p>}
    </PageSection>
  )
}

export const InSection: Story = { render: () => <WeatherSection /> }
