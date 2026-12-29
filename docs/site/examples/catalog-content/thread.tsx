import {
  Avatar,
  Comment,
  CommentAuthor,
  CommentBody,
  CommentHeader,
  Thread,
  ThreadExpander,
  ThreadItem,
  useCollapsedRange,
} from '@fx/ui'

const notes = [
  ['Ellis Reed', 'I drafted the route map for Saturday.'],
  ['Morgan Lane', 'Could we add the entrance on Pine Avenue?'],
  ['Ellis Reed', 'Yes. I marked the accessible entrance as well.'],
  ['Casey West', 'The train stop needs a label.'],
  ['Morgan Lane', 'I added the stop and the bus connection.'],
  ['Casey West', 'The updated map is ready to print.'],
] as const

export default function RouteMapDiscussion() {
  const { hiddenRange, hiddenCount, expand } = useCollapsedRange({
    total: notes.length,
    keepFirst: 1,
    keepLast: 2,
  })

  return (
    <Thread aria-label="Route map discussion">
      {notes.map(([name, note], index) => {
        if (hiddenRange && index >= hiddenRange[0] && index < hiddenRange[1]) {
          return index === hiddenRange[0] ? (
            <ThreadItem key="earlier">
              <ThreadExpander count={hiddenCount} onExpand={expand} />
            </ThreadItem>
          ) : null
        }
        return (
          <ThreadItem key={note}>
            <Comment>
              <CommentHeader>
                <CommentAuthor avatar={<Avatar label={name} decorative />} name={name} />
              </CommentHeader>
              <CommentBody>{note}</CommentBody>
            </Comment>
          </ThreadItem>
        )
      })}
    </Thread>
  )
}
