# Composition

## Composing with `render`

Pass an element to `render` to replace the element that a component renders. The component gives it its props, classes, event handlers and `ref`. Handlers and refs on your element work too, and its other props win. `Button`, `Badge`, `TextLink` and every trigger accept it. For example, a dialog trigger that looks like a `Button`:

```tsx
import { Button, Dialog, DialogContent, DialogTitle, DialogTrigger } from '@fx/ui'

<Dialog>
  <DialogTrigger render={<Button variant="outline" />}>Edit plant</DialogTrigger>
  <DialogContent>
    <DialogTitle>Edit plant</DialogTitle>
  </DialogContent>
</Dialog>
```

Buttons and triggers expect a native `<button>`. Set `nativeButton={false}` when you render anything else, such as a link:

```tsx
<Button nativeButton={false} render={<a href="/plants" />}>All plants</Button>
```

This link looks like a button, and assistive technology announces it as one. To keep it a link there too, style the link instead: `<a href="/plants" className={buttonVariants()}>`. `Badge`, `TextLink` and `TooltipTrigger` add no button role and do not need `nativeButton`. `DropdownMenuSubTrigger` is the reverse of the others: it renders a `<div>` and needs `nativeButton` only when you render a real button, as in `<DropdownMenuSubTrigger nativeButton render={<Button />}>`.

The classes of your element and of the component are joined. On a plain element, conflicts between Tailwind classes are not resolved: `render={<a className="px-0" />}` does not reliably replace the component's own padding. Put a class that overrides a style on the component itself, where it replaces the conflicting one: `<Badge className="px-0" render={<a href="/plants" />}>`.
