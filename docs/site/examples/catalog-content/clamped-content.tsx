import { ClampedContent, Prose } from '@fx/ui'

export default function TrailNotes() {
  return (
    <ClampedContent maxHeight="5rem" moreLabel="Show all trail notes" lessLabel="Show fewer notes">
      <Prose>
        <h3>North loop trail notes</h3>
        <p>Start by the picnic area and follow the blue markers past the pond.</p>
        <p>
          The wooden bridge can be slippery after rain. Use the gravel path beside the bridge if
          needed.
        </p>
        <p>At the signed junction, turn right and continue uphill to the lookout.</p>
        <p>To return to the picnic area, take the path marked with yellow arrows.</p>
      </Prose>
    </ClampedContent>
  )
}
