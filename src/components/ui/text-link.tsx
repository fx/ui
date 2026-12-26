import { useRender } from '@base-ui/react/use-render'
import { cn } from '@/lib/utils'

type TextLinkProps = useRender.ComponentProps<'a'>

/**
 * A link in running text, underlined and in the colour of the text around it. Pass `render` to use
 * the link of a router.
 */
function TextLink({ className, render, ref, ...props }: TextLinkProps) {
  return useRender({
    defaultTagName: 'a',
    render,
    ref,
    props: {
      'data-slot': 'text-link',
      className: cn(
        'underline decoration-muted-foreground underline-offset-4 ring-ring/50 transition-colors hover:decoration-current focus-visible:ring-[3px] focus-visible:outline-1 focus-visible:outline-ring/50',
        className,
      ),
      ...props,
    },
  })
}

export { TextLink }
export type { TextLinkProps }
