import { Button } from '@fx/ui'
import { useState } from 'react'

export default function FollowButton() {
  const [following, setFollowing] = useState(false)

  return (
    <Button
      variant={following ? 'default' : 'outline'}
      aria-pressed={following}
      onClick={() => setFollowing(!following)}
    >
      Follow garden updates
    </Button>
  )
}
