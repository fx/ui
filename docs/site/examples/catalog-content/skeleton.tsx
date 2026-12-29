import { Button, Card, CardContent, Skeleton } from '@fx/ui'
import { useState } from 'react'

export default function LoadingWorkshop() {
  const [loading, setLoading] = useState(true)

  return (
    <div className="grid w-full gap-3">
      <Button className="w-fit" variant="outline" onClick={() => setLoading(!loading)}>
        {loading ? 'Show workshop details' : 'Show loading state'}
      </Button>
      <output className="sr-only">
        {loading ? 'Loading workshop details.' : 'Workshop details loaded.'}
      </output>
      <Card>
        <CardContent aria-busy={loading}>
          {loading ? (
            <div aria-hidden="true" className="grid gap-2">
              <Skeleton className="h-5 w-2/3 motion-reduce:animate-none" />
              <Skeleton className="h-4 w-5/6 motion-reduce:animate-none" />
            </div>
          ) : (
            <div className="grid gap-2">
              <h3 className="font-semibold">Paper marbling</h3>
              <p className="text-sm">Friday at 2:00 PM · Studio 1</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
