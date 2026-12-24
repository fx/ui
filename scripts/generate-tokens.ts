import { renderBrowserCss, renderCss, renderDocs } from '../src/tokens/render'
import { writeOrCheck } from './generated-files'

writeOrCheck({
  source: 'src/tokens/tokens.ts',
  command: 'bun run tokens',
  outputs: [
    ['src/styles/tokens.css', renderCss()],
    ['src/browser/tokens.css', renderBrowserCss()],
    ['docs/tokens.md', renderDocs()],
  ],
})
