import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@fx/ui'
import { useState } from 'react'

export default function WorkshopCard() {
  const [reserved, setReserved] = useState(false)

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h3>Make a field journal</h3>
        </CardTitle>
        <CardDescription>Saturday, 10:00–11:30 · Studio 2</CardDescription>
      </CardHeader>
      <CardContent>
        Fold, stitch, and decorate a pocket notebook. Paper and tools are included.
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2">
        <Button disabled={reserved} onClick={() => setReserved(true)}>
          Reserve a place
        </Button>
        <output>{reserved ? 'Your place is reserved.' : ''}</output>
      </CardFooter>
    </Card>
  )
}
