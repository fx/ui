import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@fx/ui'

export default function WorkshopMaterials() {
  return (
    <Collapsible>
      <CollapsibleTrigger indicator>What to bring</CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="list-disc space-y-1 py-2 pl-6">
          <li>A notebook and pencil</li>
          <li>A reusable water bottle</li>
          <li>A tote bag for your finished print</li>
        </ul>
      </CollapsibleContent>
    </Collapsible>
  )
}
