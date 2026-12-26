import type { Meta, StoryObj } from '@storybook/react-vite'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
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
  const weather = useRef<HTMLParagraphElement>(null)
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
        onRetry={() => {
          flushSync(() => setFailed(false))
          // The button that had the focus is gone.
          weather.current?.focus()
        }}
      />
      {!failed && (
        <p ref={weather} tabIndex={-1} className="text-sm">
          Light rain until noon
        </p>
      )}
    </PageSection>
  )
}

export const InSection: Story = { render: () => <WeatherSection /> }
