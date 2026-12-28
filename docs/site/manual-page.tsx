import { Markdown } from '@fx/ui/markdown'
import { useLayoutEffect, useRef } from 'react'
import { readManual } from './manual-content'
import { manual } from './routes'

const repository = 'https://github.com/fx/ui/blob/main/'
const manualRoutes = new Map(manual.map(({ file, path }) => [file, path]))

function documentationHref(href: string, file: string) {
  if (href.startsWith('#')) return href

  const url = new URL(href, repository + file)
  if (!url.href.startsWith(repository)) return href

  const path = decodeURIComponent(url.href.slice(repository.length).split(/[?#]/)[0] ?? '')
  if (path === 'llms.txt') return '/llms.txt'
  const local = manualRoutes.get(path)
  return local ? local + url.search + url.hash : url.href
}

function setManualAnchors(article: HTMLElement) {
  const used = new Set<string>()
  for (const heading of article.querySelectorAll('h1,h2,h3,h4,h5,h6')) {
    const slug = (heading.textContent ?? '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}_\s-]/gu, '')
      .replace(/\s/g, '-')
    let id = slug
    for (let index = 1; used.has(id); index++) id = `${slug}-${index}`
    used.add(id)
    heading.id = id
  }
}

export default function ManualPage({ file }: { file: string }) {
  const region = useRef<HTMLElement>(null)
  const markdown = readManual(file)
  useLayoutEffect(() => {
    const article = region.current
    if (!article) return
    setManualAnchors(article)
    for (const link of article.querySelectorAll<HTMLAnchorElement>('a[href]')) {
      const href = link.getAttribute('href')
      if (href) link.setAttribute('href', documentationHref(href, file))
    }
    if (location.hash) {
      try {
        document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView()
      } catch {
        // Ignore a malformed fragment in the address.
      }
    }
  }, [file])

  return (
    <article ref={region} className="manual">
      <Markdown>{markdown ?? '# Guide not found'}</Markdown>
    </article>
  )
}
