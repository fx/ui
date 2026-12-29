import { Badge } from '@fx/ui'

const workshops = [
  { title: 'Printmaking', status: 'Places available', variant: 'success' },
  { title: 'Bookbinding', status: 'Waitlist', variant: 'warning' },
  { title: 'Life drawing', status: 'Registration closed', variant: 'secondary' },
] as const

export default function WorkshopAvailability() {
  return (
    <ul className="grid gap-3">
      {workshops.map(({ title, status, variant }) => (
        <li key={title} className="flex flex-wrap items-center justify-between gap-2">
          <span>{title}</span>
          <Badge variant={variant}>{status}</Badge>
        </li>
      ))}
    </ul>
  )
}
