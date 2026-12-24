import { renderCss, renderDocs } from '../src/tokens/render'
import { writeOrCheck } from './generated-files'

writeOrCheck({
  source: 'src/tokens/tokens.ts',
  command: 'bun run tokens',
  outputs: [
    ['src/styles/tokens.css', renderCss()],
    ['docs/tokens.md', renderDocs()],
  ],
})
