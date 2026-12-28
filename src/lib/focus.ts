/*
 * How a control shows the focus. The outline is a real one, so forced colours draw it in the colour
 * of the system. `outline-ring` stands without a variant, so that one class of a caller replaces it.
 */

/**
 * For a field: its own edge becomes 2px of the ring colour, half of it outside, so nothing moves. An
 * invalid field keeps its red edge and gets the ring around it. Forced colours have no red, so there
 * the edge is dashed, with a gap before the outline. Needs a border of 1px.
 * With `:focus`, as WebKit never matches `:focus-visible` on a date or time field.
 */
export const fieldFocus =
  'outline-ring focus:border-ring focus:outline-1 aria-invalid:border-field-destructive aria-invalid:focus:outline-2 forced-colors:focus:outline-3 forced-colors:aria-invalid:border-dashed forced-colors:aria-invalid:outline-offset-2'

/** For an action or a link, with the keyboard: a fine outline a little outside. */
export const actionFocus =
  'outline-ring outline-offset-2 focus-visible:outline-1 forced-colors:focus-visible:outline-3'

/** The same along the inner edge, where something clips what is outside. */
export const insetFocus =
  'outline-ring -outline-offset-1 focus-visible:outline-1 forced-colors:focus-visible:outline-3 forced-colors:focus-visible:-outline-offset-3'
