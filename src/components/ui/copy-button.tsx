import { Check, Copy, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button, type ButtonProps } from './button'

type CopyButtonProps = Omit<
  ButtonProps,
  'children' | 'dangerouslySetInnerHTML' | 'onClick' | 'aria-label' | 'render' | 'nativeButton'
> & {
  text: string
  /** Copies the text instead of the browser's clipboard. A throw or rejection shows as a failure. */
  copy?: ((text: string) => void | Promise<void>) | undefined
}

// Serialize writes across controls so an older native write cannot finish after a newer one.
let pendingWrite: Promise<boolean | null> | undefined
let latestIntent = 0

async function writeToClipboard(text: string, isCurrent: () => boolean): Promise<boolean | null> {
  if (!isCurrent()) return null
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Try the selection-based fallback when clipboard access is denied.
  }

  if (!isCurrent()) return null
  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null
  const area = document.createElement('textarea')
  area.value = text
  area.readOnly = true
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.append(area)
  try {
    area.select()
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    area.remove()
    active?.focus()
  }
}

async function queueWrite(text: string, isWanted: () => boolean): Promise<boolean | null> {
  const intent = ++latestIntent
  const isCurrent = () => isWanted() && intent === latestIntent
  const write = () => writeToClipboard(text, isCurrent)
  const operation = pendingWrite ? pendingWrite.then(write) : write()
  pendingWrite = operation
  void operation.then(() => {
    if (pendingWrite === operation) pendingWrite = undefined
  })
  const success = await operation
  return isCurrent() ? success : null
}

async function succeeds(action: () => void | Promise<void>): Promise<boolean> {
  try {
    await action()
    return true
  } catch {
    return false
  }
}

/** An icon button that copies `text`, and shows for a moment if that worked. */
function CopyButton({ text, copy, variant = 'ghost', size = 'icon', ...props }: CopyButtonProps) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const attempt = useRef(0)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      attempt.current++
      clearTimeout(timer.current)
    }
  }, [])

  async function handleClick() {
    const current = ++attempt.current
    clearTimeout(timer.current)
    setStatus('idle')
    const isCurrent = () => mounted.current && current === attempt.current
    // Keeps an older copy to the clipboard from finishing after this one.
    if (copy) latestIntent++
    // Starts within the click, because browsers only allow copying then.
    const success = await (copy ? succeeds(() => copy(text)) : queueWrite(text, isCurrent))
    if (!isCurrent() || success === null) return
    setStatus(success ? 'copied' : 'failed')
    timer.current = setTimeout(() => setStatus('idle'), 1500)
  }

  const label =
    status === 'copied' ? 'Copied' : status === 'failed' ? 'Copy failed' : 'Copy to clipboard'
  return (
    <>
      <Button
        {...props}
        data-slot="copy-button"
        variant={variant}
        size={size}
        aria-label={label}
        onClick={handleClick}
      >
        {status === 'copied' ? <Check /> : status === 'failed' ? <X /> : <Copy />}
      </Button>
      <output className="sr-only">{status === 'idle' ? '' : label}</output>
    </>
  )
}

export { CopyButton }
export type { CopyButtonProps }
