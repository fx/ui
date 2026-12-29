import { Button, DetailView, type ResourceField } from '@fx/ui'
import { useState } from 'react'

const plot = { size: '8 m²', sun: 'Afternoon', next: 'Check the drip line' }
const fields: ResourceField<typeof plot>[] = [
  { id: 'size', label: 'Area' },
  { id: 'sun', label: 'Sunlight' },
  { id: 'next', label: 'Next task' },
]

export default function PlotDetail() {
  const [state, setState] = useState<'ready' | 'loading' | 'missing' | 'error'>('ready')
  return (
    <div className="grid w-full gap-4">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setState('ready')}>East plot</Button>
        <Button variant="outline" onClick={() => setState('loading')}>
          Loading
        </Button>
        <Button variant="outline" onClick={() => setState('missing')}>
          Missing
        </Button>
        <Button variant="outline" onClick={() => setState('error')}>
          Error
        </Button>
      </div>
      <DetailView
        item={state === 'ready' ? plot : null}
        fields={fields}
        loading={state === 'loading'}
        error={state === 'error' ? 'The plot could not be loaded.' : undefined}
        onRetry={() => setState('ready')}
      >
        <p>Plant cool-season crops here. The bed gets shade until noon.</p>
      </DetailView>
    </div>
  )
}
