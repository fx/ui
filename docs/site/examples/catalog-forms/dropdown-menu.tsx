import {
  Button,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@fx/ui'
import { useState } from 'react'

export default function ReadingQueueActions() {
  const [completed, setCompleted] = useState(false)
  const [showCompleted, setShowCompleted] = useState(true)

  return (
    <div className="grid justify-items-start gap-3">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" />}>
          Reading queue actions
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem disabled={completed} onClick={() => setCompleted(true)}>
            Mark first article as read
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!completed} onClick={() => setCompleted(false)}>
            Mark first article as unread
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem checked={showCompleted} onCheckedChange={setShowCompleted}>
            Show read articles
          </DropdownMenuCheckboxItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ul className="list-disc ps-5 text-sm">
        {(showCompleted || !completed) && <li>How rivers shape valleys{completed && ' (read)'}</li>}
        <li>Reading a topographic map</li>
      </ul>
    </div>
  )
}
