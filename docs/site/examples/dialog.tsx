import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from '@fx/ui'

export default function WateringDialog() {
  return (
    <Dialog>
      <DialogTrigger render={<Button />}>View watering notes</DialogTrigger>
      <DialogContent>
        <DialogTitle>Watering notes</DialogTitle>
        <DialogDescription>
          Water the raised beds early in the morning. Let the top of the soil dry between waterings.
        </DialogDescription>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Done</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
