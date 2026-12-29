import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@fx/ui'

const stock = [
  { name: 'Paper', location: 'Drawer', quantity: 120 },
  { name: 'Black ink', location: 'Cabinet', quantity: 8 },
  { name: 'Brayers', location: 'Rack', quantity: 14 },
]

export default function StudioInventory() {
  return (
    <Table className="table-fixed">
      <TableCaption>Supplies in the print studio</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Supply</TableHead>
          <TableHead scope="col">Location</TableHead>
          <TableHead scope="col" className="w-16 text-right">
            Count
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {stock.map(({ name, location, quantity }) => (
          <TableRow key={name}>
            <TableHead scope="row" className="whitespace-normal wrap-anywhere">
              {name}
            </TableHead>
            <TableCell className="whitespace-normal wrap-anywhere">{location}</TableCell>
            <TableCell className="text-right tabular-nums">{quantity}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
