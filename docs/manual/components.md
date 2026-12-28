# Component recipes

## Markdown

`Markdown` shows text that others wrote, in the style of `Prose`. It has its own entry point, because the parser is large:

```tsx
import { Markdown } from '@fx/ui/markdown'

<Markdown size="sm" compactHeadings>{note.text}</Markdown>
```

It knows CommonMark and GitHub's tables, task lists, strikethrough and bare links, and is made for untrusted text:

- HTML in the text is shown as text. Markdown between the tags still works.
- Links are written `[text](url)` or `<url>`. A bare address that starts with `https://`, `http://` or `www.`, and a bare email address, is a link too, without the punctuation after it. Quotation marks and Chinese and Japanese punctuation end an address, but letters straight after one belong to it, so put a space before them. Emphasis and entities in a bare address are read first, so put one like `<https://example.com/_a_>` in angle brackets.
- Links go to `http`, `https`, `mailto`, `tel` and relative addresses. A link to anything else is only its text.
- Images are links, because loading one tells its host about the reader. `images` shows those from `http`, `https` and relative addresses.
- Text that would take the parser too long is shown as it is. The slowest texts found below these limits took about two seconds in Node.js on a server; slower devices need longer:
  - 100,000 characters
  - 3,000 lines, where each quote or list that starts on a line counts as one more
  - 30,000 characters without a blank line between them, where each line break, tab, null character, backslash and `&` counts as ten more
  - 2,000 of the characters `* _ ~ [` without a blank line between them, where the `!` of an image counts too, and a backtick after a backslash counts as three. Text uses up a share of this limit and of the one above, which grows with the square of its size, and the shares of the whole text add up
  - 55 quotes and lists in each other, where two columns of indentation before one count as another
  - 100 levels of nesting of any kind, where a list has two
  - 100,000 characters added by references such as `[text][name]`, where each adds the address and the title of its definition, and an image without a text adds the address twice

`linkPatterns` makes links of other things that the text mentions. Each entry has a `pattern` and a function `href` that returns the address for a match:

```tsx
import { Markdown, type MarkdownLinkPattern } from '@fx/ui/markdown'

const linkPatterns: MarkdownLinkPattern[] = [
  { pattern: /\bBED-(\d+)\b/, href: ([, number]) => `/beds/${number}` },
  { pattern: /@([\p{L}\d]+)/u, href: ([, name = '']) => `/gardeners/${encodeURIComponent(name)}` },
]

<Markdown linkPatterns={linkPatterns}>{note.text}</Markdown>
```

- Nothing changes in code, links, bare addresses and the texts of images, or in text shown as it is because of the limits above. Where two matches overlap, the one of the earlier pattern counts.
- If `href` returns nothing, an empty text or an address that a link may not go to, the match stays text. So do empty matches, those of only spaces, and all further ones once the addresses for a text have more than 100,000 characters together.
- A pattern sees one piece of text at a time, so a match cannot go across emphasis, code or a link. `^` and `$` are the ends of such a piece, and the second argument of `href` tells what is beyond them.
- `href` runs while rendering, so it must not change anything. Encode what you put into an address with `encodeURIComponent`, as others wrote it.
- The limits above do not cover your patterns: an expression that is slow on some texts blocks the page.

The second argument of `href` has the one character directly `before` and `after` the match. It is `'\n'` for a line break, and `''` where the paragraph, heading or table cell starts or ends. This links `BED-12` only where it stands alone, and not in `*BED-12*` or `[north](/north)BED-12`:

```tsx
const linkPatterns: MarkdownLinkPattern[] = [
  {
    pattern: /\bBED-(\d+)\b/,
    href: ([, number], { before, after }) =>
      /^\s?$/.test(before) && /^[\s.,]?$/.test(after) ? `/beds/${number}` : null,
  },
]
```

Beside emphasis, code, a link or an image, the character is the mark in the Markdown source: the `*` of `*BED-12*`, the `)` of the link, or a backtick. The same character can also be a part of the text, as in `\*BED-12`. It is a mark only at the end of a piece: `before` where `match.index` is 0, and `after` where `match.index + match[0].length` is `match.input.length`.

Relative links reach `onNavigate` of the `Page` around them. If your page enforces Trusted Types, make your bundler use `index.js` of the package `decode-named-character-reference`, not its `index.dom.js`, which sets `innerHTML`.

## Status colours

`Badge` and `Alert` both have the variants `success`, `warning`, `info` and `destructive`:

```tsx
<Badge variant="warning">Dry</Badge>
<Alert variant="success">
  <AlertTitle>Watered</AlertTitle>
  <AlertDescription>The next time is on Friday.</AlertDescription>
</Alert>
```

The colours are pairs of tokens, such as `--warning` for the text and `--warning-surface` behind it. Not everyone sees the colour, so say the status in the text or with an icon that has a label.

## Tables

A `TableRow` with `aria-selected`, `aria-current` or `data-state="selected"` is drawn as selected. Use `aria-current` for the row of what the page shows, for example beside a detail view:

```tsx
<TableRow aria-current={plant.id === shown ? 'true' : undefined}>
```

## Collapsible

`CollapsibleTrigger` has a chevron that shows whether the content is open. If your trigger has an `<svg>` of its own, that takes the place of the chevron: turn it with `in-data-panel-open:rotate-180`. Set `indicator` to have the chevron beside an icon that is decoration, or `indicator={false}` to have none.

## Combobox

`ComboboxInput` is the whole control: a box with the input and the button that opens the list. Its `className` goes to the box, and its `ref` and other props to the input. With `multiple`, put `ComboboxChips` in it to show the chosen values. Each `ComboboxChip` has its own remove button.

```tsx
<Combobox items={['Apple', 'Banana', 'Cherry']} multiple>
  <ComboboxInput aria-label="Fruit" placeholder="Search fruit" className="w-80">
    <ComboboxChips>{(fruit) => <ComboboxChip key={String(fruit)}>{String(fruit)}</ComboboxChip>}</ComboboxChips>
  </ComboboxInput>
  <ComboboxContent>
    <ComboboxEmpty />
    <ComboboxList>
      {(fruit: string) => <ComboboxItem key={fruit} value={fruit}>{fruit}</ComboboxItem>}
    </ComboboxList>
  </ComboboxContent>
</Combobox>
```

With `variant="dropdown"`, `ComboboxInput` is a button that shows the value; put `ComboboxSearch` in the content to filter the list. `disabled` on `ComboboxInput` disables the input, its button and its chips, but not a popup that is kept open with `open`. `disabled` on `Combobox` also disables the popup, and leaves the value out when a form is submitted.

## Toasts

Render `<Toaster />` once, anywhere in the page, and call `toast()` from any code:

```tsx
import { Toaster, toast } from '@fx/ui'

<Toaster />

toast('Saved')
toast({
  title: 'Plant removed',
  description: 'Its notes are gone too.',
  action: { label: 'Undo', onClick: restorePlant },
})
```

`toast()` returns an id. Pass the same `id` again to replace a toast that is still open, and close one with `toast.close(id)` or all of them with `toast.close()`. A toast closes by itself after five seconds; set `timeout` on the toast or on the `Toaster` to change that, and use `0` to keep it open. `priority: 'high'` announces it at once. `limit` on the `Toaster` sets how many are visible, three by default.

## Confirmations and sheets

`ConfirmDialog` asks before an action. It is an `alertdialog`: a click outside does not close it. Control it with `open` and `onOpenChange`, and close it yourself in `onConfirm`, so that it can stay open with `pending` or `error`.

```tsx
<ConfirmDialog
  open={open}
  onOpenChange={setOpen}
  title="Remove this plant?"
  description="Its notes are removed too."
  confirmLabel="Remove"
  variant="destructive"
  onConfirm={removePlant}
/>
```

When the content is taller than the popup, it scrolls inside. The actions and the close button of a `ConfirmDialog` stay in place, and so does the close button of a `Sheet`.

## Toggle groups

The value of a `ToggleGroup` is always an array. One item can be pressed at a time, or several with `multiple`.

```tsx
<ToggleGroup aria-label="Alignment" value={value} onValueChange={setValue}>
  <ToggleGroupItem value="left">Left</ToggleGroupItem>
  <ToggleGroupItem value="right">Right</ToggleGroupItem>
</ToggleGroup>
```

## Date ranges

`DateRangeFields` is two native date inputs under one legend. The value is `{ from, to }`, with dates such as `2026-03-14` or `''` for none. It accepts any order, so check it yourself and pass a message as `error`.

```tsx
<DateRangeFields
  legend="Planted"
  value={range}
  onChange={setRange}
  error={range.from && range.to && range.from > range.to ? 'The end is before the start' : undefined}
/>
```

## Copy buttons

`CopyButton` and `TextBlock` copy their `text`, and `CommandBlock` its `commands`, to the clipboard. Pass `copy`, a function that takes the text, to copy in another way. The button shows a failure when the function throws or its promise rejects.

Use `CommandBlock` for commands, and `TextBlock` for other preformatted text, such as JSON or logs. `TextBlock` shows the text exactly as given, without syntax colours:

```tsx
<TextBlock label="Plant" text={JSON.stringify(plant, null, 2)} style={{ maxHeight: '20rem' }} />
```

Set a maximum height with `style` or a class, as above. Text that does not fit scrolls in both directions, also with the keyboard. The height includes the label: `6rem` is enough for a label of one line, and a longer label needs more. With room for the label and the button, both stay in view.

## Links in text

A plain `<a>` looks like the text around it. `TextLink` is a link for running text: in the same colour, but underlined. Links inside `Prose` and `Markdown` have their own style already.

```tsx
<p>
  The fern stands in the <TextLink href="/beds/north">North bed</TextLink>.
</p>
```

For the link of a router, pass it to `render`: `<TextLink render={<Link to="/beds/north" />}>North bed</TextLink>`.

## Comment threads

The comment-thread parts are presentational and compose like `Card`: they render whatever you pass in and do no data fetching or Markdown parsing. Rendering Markdown or HTML into React nodes is the consumer's job, so `comment.content` below is already-rendered React content, not an HTML string.

```tsx
import {
  Avatar, ClampedContent, Comment, CommentAuthor, CommentBody, CommentHeader, CommentMeta,
  type IdentityTone, identityIndex, Prose, Thread, ThreadExpander, ThreadItem, useCollapsedRange,
} from '@fx/ui'

function Comments({ comments }) {
  const { hiddenRange, hiddenCount, expand } = useCollapsedRange({ total: comments.length })
  return (
    <Thread aria-label="Comments">
      {comments.map((comment, index) => {
        if (hiddenRange && index >= hiddenRange[0] && index < hiddenRange[1]) {
          return index === hiddenRange[0] ? (
            <ThreadItem key="earlier">
              <ThreadExpander count={hiddenCount} onExpand={expand} />
            </ThreadItem>
          ) : null
        }
        const tone = identityIndex(comment.authorId) as IdentityTone
        return (
          <ThreadItem key={comment.id}>
            <Comment accent={tone}>
              <CommentHeader>
                <CommentAuthor
                  avatar={<Avatar label={comment.author} tone={tone} size="sm" decorative />}
                  name={comment.author}
                />
                <CommentMeta>· {comment.time}</CommentMeta>
              </CommentHeader>
              <CommentBody>
                <ClampedContent>
                  <Prose size="sm" compactHeadings>{comment.content}</Prose>
                </ClampedContent>
              </CommentBody>
            </Comment>
          </ThreadItem>
        )
      })}
    </Thread>
  )
}
```

### Identity colours

The theme defines eight accent tones, `--identity-1` to `--identity-8`, each with an `-foreground` pair, in light and dark; Tailwind sees them as `bg-identity-N`, `text-identity-N-foreground`, `border-identity-N` and so on. `identityIndex(key, count = 8)` hashes a stable key (FNV-1a) to a tone in `1..count`, so a person keeps the same colour everywhere.

### Avatar

A small avatar with initials (derived from `label` unless `initials` is given) or an `icon`. `tone` is `neutral`, `inverse` or an identity tone `1`–`8`; `size` is `sm` or `md`. It is a labelled `img`, or hidden from assistive technology with `decorative` when a visible name sits next to it.

### Prose

Typography wrapper for rich text. It styles the React children you pass and does not parse Markdown or render HTML strings. All its colours come from the text colour around it: muted text, borders and code backgrounds are fainter shades of it. So it follows light and dark mode without `prose-invert`, and stays readable on a card with its own colours if that card also sets its text colour. An element with its own theme, such as a nested `.dark` section, needs `bg-background text-foreground` for the same reason. `size` is `sm` (13px) or `base` (14px); `compactHeadings` keeps headings at body size so content never outweighs a surrounding header.

### ClampedContent

Clips content taller than `maxHeight` (default `20rem`) at a dashed line, with a Show more / Show less toggle. `fadeFrom` (default `var(--card)`) is the colour of the strip below the line, so set it to that of the surface behind the content. It only clamps when the content exceeds `maxHeight × threshold` (default `1.5`), expands when focus moves into the clipped region, and supports `expanded`/`defaultExpanded`/`onExpandedChange`. Measuring needs `ResizeObserver`; without it the content is shown in full.

### Comment

`Comment` is an `<article>` card with a 2px left stripe in its `accent` (`neutral`, `inverse` or `1`–`8`) and an optional `highlighted` ring. Compose it with `CommentHeader`, `CommentAuthor` (`avatar`, `name`, `meta`), `CommentMeta`, `CommentAction`, `CommentBody` and `CommentFooter`. A `CommentAction` placed directly in `CommentHeader` stays pinned top-right while the rest of the header wraps on narrow screens.

### Thread

`Thread` is an ordered list of `ThreadItem`s and needs an `aria-label` or `aria-labelledby`. `useCollapsedRange({ total, keepFirst = 1, keepLast = 5, minHidden = 3, forceVisible })` returns the `[start, end)` range to replace with a `ThreadExpander` ("Show N earlier comments"), or `null` when fewer than `minHidden` items would be hidden or a `forceVisible` index falls inside it. `expand()` reveals everything at once.
