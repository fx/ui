import { entriesText, fieldEntries, type ResourceField } from './resource'

/** Shows a field of an item. Internal: the patterns share it. */
function FieldValue<Item>({ field, item }: { field: ResourceField<Item>; item: Item }) {
  if (field.render) return field.render(item)
  const entries = fieldEntries(field, item)
  const text = entriesText(field, entries)
  const [first] = entries
  if (first === undefined)
    return (
      <>
        <span aria-hidden="true" className="text-muted-foreground">
          –
        </span>
        <span className="sr-only">None</span>
      </>
    )
  return typeof first === 'object' ? <time dateTime={first.toISOString()}>{text}</time> : text
}

export { FieldValue }
