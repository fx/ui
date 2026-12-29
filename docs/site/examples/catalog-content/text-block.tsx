import { TextBlock } from '@fx/ui'

const printSettings = JSON.stringify(
  {
    paper: 'A4',
    orientation: 'portrait',
    copies: 3,
    marginsMm: { top: 15, bottom: 15, left: 20, right: 20 },
  },
  null,
  2,
)

export default function PrintSettings() {
  return (
    <TextBlock className="max-h-40 w-full" label="Print settings (JSON)" text={printSettings} />
  )
}
