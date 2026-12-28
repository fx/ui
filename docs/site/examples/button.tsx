import { Button } from '@fx/ui'
import { useState } from 'react'

export default function FollowButton() {
  const [following, setFollowing] = useState(false)

  return (
    <Button aria-pressed={following} onClick={() => setFollowing(!following)}>
      Follow garden updates
    </Button>
  )
}
