import { CopyButton } from '@fx/ui'

const bookingReference = 'ATLAS-2048'

export default function BookingReference() {
  return (
    <div>
      <p className="text-sm text-muted-foreground">Booking reference</p>
      <div className="flex items-center gap-2">
        <code>{bookingReference}</code>
        <CopyButton text={bookingReference} variant="outline" />
      </div>
    </div>
  )
}
