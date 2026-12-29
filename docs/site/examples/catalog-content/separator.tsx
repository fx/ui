import { Separator } from '@fx/ui'

export default function PickupInformation() {
  return (
    <div className="grid w-full gap-3">
      <section>
        <h3 className="font-medium">Pickup window</h3>
        <p>Thursday, 3:00–6:00 PM</p>
      </section>
      <Separator />
      <section>
        <h3 className="font-medium">Pickup location</h3>
        <p>Collection desk by the main entrance</p>
      </section>
    </div>
  )
}
