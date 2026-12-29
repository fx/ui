import { readManual } from './manual-content'
import { examples, manual, reference } from './routes'

const index = [
  ...manual.map((page) => ({
    ...page,
    text: (readManual(page.file) ?? '')
      .replace(/^```[^\n]*\n[\s\S]*?^```[^\n]*$/gm, '')
      .replace(/\[([^\]]+)\]\([^\n)]+\)/g, '$1')
      .replace(/[`*_#]/g, '')
      .replace(/\s+/g, ' ')
      .trim(),
  })),
  ...[...examples, reference].map((page) => ({ ...page, text: '' })),
].map((page) => ({
  ...page,
  label: `${page.title} ${page.description}`.toLowerCase(),
  body: page.text.toLowerCase(),
}))

export default function SearchResults({ terms }: { terms: string[] }) {
  const results = index
    .filter(({ label, body }) => terms.every((term) => label.includes(term) || body.includes(term)))
    .sort((a, b) => {
      const score = (label: string) => terms.filter((term) => label.includes(term)).length
      return score(b.label) - score(a.label)
    })

  return (
    <>
      <output>{results.length ? `${results.length} matching pages` : 'No matching pages'}</output>
      <ul>
        {results.map(({ path, title, description }) => (
          <li key={path}>
            <a href={path}>
              <strong>{title}</strong>
              <span>{description}</span>
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}
