import { Button, Input } from '@fx/ui'
import { BookOpen, Code2, Github, Layers, Menu, Search } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { examples, manual, navigation } from './routes'
import './site.css'

const ExamplePage = lazy(() => import('./example-pages'))
const ManualPage = lazy(() => import('./manual-page'))
const SearchResults = lazy(() => import('./search-results'))

const pathname = `${location.pathname.replace(/\/index\.html$/, '').replace(/\/+$/, '')}/`
const activeExample = examples.find(({ path }) => path === pathname)
const activeManual = manual.find(({ path }) => path === pathname)

function applyPreference(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // The active preference still works when storage is unavailable.
  }
}

function Appearance() {
  const root = document.documentElement
  return (
    <div className="appearance">
      <div>
        <label htmlFor="site-theme">Theme</label>
        <select
          id="site-theme"
          defaultValue={root.dataset.fxTheme}
          onChange={({ target }) => {
            root.dataset.fxTheme = target.value
            applyPreference('fx-ui-theme', target.value)
          }}
        >
          <option value="webtui">WebTUI</option>
          <option value="flat">Flat</option>
        </select>
      </div>
      <div>
        <label htmlFor="site-mode">Mode</label>
        <select
          id="site-mode"
          defaultValue={root.classList.contains('dark') ? 'dark' : 'light'}
          onChange={({ target }) => {
            root.classList.toggle('dark', target.value === 'dark')
            applyPreference('fx-ui-mode', target.value)
          }}
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </div>
    </div>
  )
}

function DocumentationSearch() {
  const [query, setQuery] = useState('')
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  return (
    <search className="search" aria-label="Documentation">
      <Search aria-hidden="true" size={17} />
      <Input
        type="search"
        aria-label="Search documentation"
        placeholder="Search documentation"
        value={query}
        onChange={({ target }) => setQuery(target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setQuery('')
        }}
      />
      {terms.length > 0 && (
        <div className="search-results">
          <Suspense fallback={<output>Loading search…</output>}>
            <SearchResults terms={terms} />
          </Suspense>
        </div>
      )}
    </search>
  )
}

function Sidebar({ expanded }: { expanded: boolean }) {
  return (
    <nav
      id="documentation-nav"
      aria-label="Documentation"
      className="sidebar"
      data-expanded={expanded}
    >
      <a href="/" aria-current={pathname === '/' ? 'page' : undefined}>
        Home
      </a>
      {navigation.map(({ title, links }) => (
        <details key={title} open={links.some(({ path }) => path === pathname)}>
          <summary>{title}</summary>
          <ul>
            {links.map(({ path, title }) => (
              <li key={path}>
                <a href={path} aria-current={pathname === path ? 'page' : undefined}>
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </details>
      ))}
      <a href="/llms.txt">API reference</a>
    </nav>
  )
}

function HomePage() {
  return (
    <article>
      <header className="hero">
        <h1>@fx/ui</h1>
        <p>React components for building practical, accessible interfaces.</p>
        <div className="hero-actions">
          <a className="primary-link" href="/manual/getting-started/">
            Get started
          </a>
          <a className="secondary-link" href="/components/button/">
            Explore components
          </a>
        </div>
      </header>
      <section className="home-links" aria-label="Documentation sections">
        <a href="/manual/">
          <BookOpen aria-hidden="true" />
          <strong>Manual</strong>
          <span>Set up the library, choose a theme and compose components.</span>
        </a>
        <a href="/patterns/resource-list/">
          <Layers aria-hidden="true" />
          <strong>Patterns</strong>
          <span>Put components together to build screens.</span>
        </a>
        <a href="/examples/plant-directory/">
          <Layers aria-hidden="true" />
          <strong>Example screens</strong>
          <span>See a directory, board, dashboard and discussion in use.</span>
        </a>
        <a href="/llms.txt">
          <Code2 aria-hidden="true" />
          <strong>API reference</strong>
          <span>Find exports, props, tokens and utilities in plain text.</span>
        </a>
      </section>
    </article>
  )
}

function App() {
  const [expanded, setExpanded] = useState(false)
  return (
    <>
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <header className="masthead">
        <div className="masthead-inner">
          <a className="wordmark" href="/">
            @fx/ui
          </a>
          <DocumentationSearch />
          <Appearance />
          <a className="repository-link" href="https://github.com/fx/ui">
            <Github aria-hidden="true" size={18} />
            GitHub
          </a>
          <Button
            className="navigation-toggle"
            variant="outline"
            aria-expanded={expanded}
            aria-controls="documentation-nav"
            onClick={() => setExpanded(!expanded)}
          >
            <Menu aria-hidden="true" size={16} />
            Menu
          </Button>
        </div>
      </header>
      <div className="site-layout">
        <Sidebar expanded={expanded} />
        <main id="content" tabIndex={-1}>
          <Suspense fallback={<output>Loading documentation…</output>}>
            {pathname === '/' ? (
              <HomePage />
            ) : activeManual ? (
              <ManualPage file={activeManual.file} />
            ) : activeExample ? (
              <ExamplePage page={activeExample} />
            ) : (
              <article>
                <h1>Page not found</h1>
                <p>
                  <a href="/">Return to the documentation home.</a>
                </p>
              </article>
            )}
          </Suspense>
        </main>
      </div>
    </>
  )
}

const container = document.getElementById('root')
if (container) createRoot(container).render(<App />)
