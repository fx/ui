import {
  Button,
  Checkbox,
  Label,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@fx/ui'
import { useId, useState } from 'react'

export default function PackingChecklist() {
  const id = useId()
  const [packed, setPacked] = useState(false)

  return (
    <div className="grid justify-items-start gap-2">
      <p className="text-sm">{packed ? 'Tent packed.' : 'Tent still to pack.'}</p>
      <Sheet>
        <SheetTrigger render={<Button variant="outline" />}>Open packing checklist</SheetTrigger>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>Packing checklist</SheetTitle>
            <SheetDescription>Changes are saved as you check each item.</SheetDescription>
          </SheetHeader>
          <div className="flex items-center gap-2">
            <Checkbox id={id} checked={packed} onCheckedChange={setPacked} />
            <Label htmlFor={id}>Tent and groundsheet</Label>
          </div>
          <SheetFooter>
            <SheetClose render={<Button />}>Done</SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}
