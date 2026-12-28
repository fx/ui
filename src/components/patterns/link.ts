import { actionFocus } from '@/lib/focus'
import { cn } from '@/lib/utils'

/** The links that patterns draw. Without a transition, which would lag behind a bar. */
export const linkClass = cn(
  'underline decoration-muted-foreground underline-offset-4 hover:decoration-current',
  actionFocus,
)
