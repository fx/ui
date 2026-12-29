import {
  Avatar,
  Button,
  Comment,
  CommentAction,
  CommentAuthor,
  CommentBody,
  CommentFooter,
  CommentHeader,
  CommentMeta,
} from '@fx/ui'
import { useState } from 'react'

export default function EditorialComment() {
  const [resolved, setResolved] = useState(false)

  return (
    <Comment accent={3} highlighted={!resolved}>
      <CommentHeader>
        <CommentAuthor
          avatar={<Avatar label="Ellis Reed" tone={3} decorative />}
          name="Ellis Reed"
        />
        <CommentMeta>
          <time dateTime="2026-05-12">12 May</time>
        </CommentMeta>
        <CommentAction>
          <Button size="sm" variant="outline" onClick={() => setResolved(!resolved)}>
            {resolved ? 'Reopen' : 'Resolve'}
          </Button>
        </CommentAction>
      </CommentHeader>
      <CommentBody>
        Could we move the map before the route notes? It would make the directions easier to follow.
      </CommentBody>
      <CommentFooter>
        <output>{resolved ? 'Resolved' : 'Open feedback'}</output>
      </CommentFooter>
    </Comment>
  )
}
