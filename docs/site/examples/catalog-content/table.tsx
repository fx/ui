import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@fx/ui'

const stock = [
  { name: 'Cartridge paper', location: 'Paper drawer', quantity: 120 },
  { name: 'Black ink', location: 'Ink cabinet', quantity: 8 },
  { name: 'Soft brayers', location: 'Tool rack', quantity: 14 },
]

export default function StudioInventory() {
  return (
    <Table>
      <TableCaption>Supplies in the print studio</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Supply</TableHead>
          <TableHead scope="col">Location</TableHead>
          <TableHead scope="col" className="text-right">
            Quantity
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {stock.map(({ name, location, quantity }) => (
          <TableRow key={name}>
            <TableHead scope="row">{name}</TableHead>
            <TableCell>{location}</TableCell>
            <TableCell className="text-right tabular-nums">{quantity}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
