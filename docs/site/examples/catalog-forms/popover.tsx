import {
  Button,
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@fx/ui'

export default function PickupHours() {
  return (
    <div className="grid justify-items-start gap-2">
      <p className="text-sm">Your order will be ready at the market stall.</p>
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>See pickup hours</PopoverTrigger>
        <PopoverContent>
          <PopoverHeader>
            <PopoverTitle>Pickup hours</PopoverTitle>
            <PopoverDescription>Collect your order before the market closes.</PopoverDescription>
          </PopoverHeader>
          <dl className="mt-3 grid grid-cols-[1fr_auto] gap-2">
            <dt>Saturday</dt>
            <dd>09:00–14:00</dd>
            <dt>Sunday</dt>
            <dd>10:00–13:00</dd>
          </dl>
        </PopoverContent>
      </Popover>
    </div>
  )
}
