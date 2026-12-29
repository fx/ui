import { CommandBlock } from '@fx/ui'

export default function StartDevelopment() {
  return (
    <CommandBlock
      className="w-full"
      label="Install dependencies and start the app"
      commands={['npm ci', 'npm run dev']}
    />
  )
}
