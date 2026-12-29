import { Avatar } from '@fx/ui'

const contributors = [
  { name: 'Ellis Reed', role: 'Illustration', tone: 2 },
  { name: 'Morgan Lane', role: 'Copy editing', tone: 5 },
] as const

export default function Contributors() {
  return (
    <ul className="grid gap-3">
      {contributors.map(({ name, role, tone }) => (
        <li key={name} className="flex items-center gap-2">
          <Avatar label={name} tone={tone} decorative />
          <div>
            <p>{name}</p>
            <p className="text-sm text-muted-foreground">{role}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}
