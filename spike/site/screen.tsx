// A consumer's screen, served as written: only its types and JSX are compiled, one file at a time.

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from 'tx:ui'
import { useState } from 'react'

interface Plant {
  name: string
  light: 'low' | 'medium' | 'bright'
  indoor: boolean
}

const initial: Plant[] = [
  { name: 'Fern', light: 'low', indoor: true },
  { name: 'Lavender', light: 'bright', indoor: false },
  { name: 'Pothos', light: 'medium', indoor: true },
]

export default function Plants() {
  const [plants, setPlants] = useState<Plant[]>(initial)
  const [open, setOpen] = useState(false)
  function add(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setPlants([
      ...plants,
      {
        name: String(data.get('name')),
        light: data.get('light') as Plant['light'],
        indoor: data.get('indoor') === 'on',
      },
    ])
    setOpen(false)
  }
  return (
    <TooltipProvider>
      <main className="flex flex-col gap-4 p-6 max-w-4xl mx-auto">
        <div className="flex items-center justify-between">
          <h1 id="title" className="text-2xl font-semibold">
            Plants
          </h1>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button id="open">Add plant</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add a plant</DialogTitle>
                <DialogDescription>It joins the end of the table.</DialogDescription>
              </DialogHeader>
              <form id="form" onSubmit={add} className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" name="name" required />
                </div>
                <div className="grid gap-2">
                  <Label>Light</Label>
                  <Select name="light" defaultValue="medium">
                    <SelectTrigger id="light">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">low</SelectItem>
                      <SelectItem value="medium">medium</SelectItem>
                      <SelectItem value="bright">bright</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Label>
                  <Checkbox name="indoor" /> Indoor
                </Label>
                <DialogFooter>
                  <DialogClose>Cancel</DialogClose>
                  <Button id="save" type="submit">
                    Save
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>All plants</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Light</TableHead>
                  <TableHead>Place</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plants.map((plant) => (
                  <TableRow key={plant.name}>
                    <TableCell>{plant.name}</TableCell>
                    <TableCell>
                      <Tooltip>
                        <TooltipTrigger>
                          <Badge>{plant.light}</Badge>
                        </TooltipTrigger>
                        <TooltipContent>Light needed</TooltipContent>
                      </Tooltip>
                    </TableCell>
                    <TableCell>{plant.indoor ? 'indoors' : 'garden'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </TooltipProvider>
  )
}
