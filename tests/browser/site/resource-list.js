// Lists of five columns, with long texts and short ids.
import { Badge, ResourceList } from '@fx/ui'
import { createElement as h } from 'react'
import { createRoot } from 'react-dom/client'

const texts = {
  spaces: 'Climbing rose '.repeat(36).slice(0, 500),
  word: 'rose'.repeat(125),
}
const plant = { id: 7, name: 'Fern', bed: 'North', light: 'Half sun', height: 45, soil: 'Loam' }

/** The five columns, with settings for some. */
const columns = (settings = {}) =>
  ['name', 'bed', 'light', 'height', 'soil'].map((id) => ({ id, label: id, ...settings[id] }))

const list = (id, item, fields, props) =>
  h(ResourceList, {
    key: id,
    id,
    label: id,
    search: false,
    items: [{ ...plant, ...item }],
    fields,
    ...props,
  })

const link = { itemHref: ({ id }) => `#plant-${id}` }

const long = Object.entries(texts).flatMap(([kind, text]) => [
  ...['cut', 'wrap'].flatMap((longText) => [
    list(`title-${longText}-${kind}`, { name: text }, columns({ name: { longText } }), link),
    list(`other-${longText}-${kind}`, { bed: text }, columns({ bed: { longText } })),
    list(
      `two-${longText}-${kind}`,
      { bed: text, soil: text },
      columns({ bed: { longText }, soil: { longText } }),
    ),
  ]),
  list(
    `both-${kind}`,
    { name: text, bed: text, soil: text },
    columns({
      name: { longText: 'cut', width: 'content' },
      bed: { longText: 'cut' },
      soil: { longText: 'wrap', width: 'content' },
    }),
    link,
  ),
])

const ids = [
  { id: 'id', label: 'Id', width: 'content' },
  ...columns({ name: { longText: 'cut' } }).slice(0, 4),
]

const end = { longText: 'cut', align: 'end', width: 'content' }

createRoot(document.getElementById('root')).render(
  h(
    'div',
    { className: 'flex flex-col gap-4 p-4' },
    long,
    list('ids', { name: texts.spaces }, ids, link),
    list('loading', {}, ids, { items: [], loading: true }),
    list('failed', {}, ids, { items: [], error: 'The server does not answer.' }),
    list(
      'end',
      { name: 'Oak', bed: 'A', height: texts.word },
      columns({ name: end, light: { align: 'end' }, height: end }),
      link,
    ),
    list(
      'render',
      {},
      columns({
        light: { longText: 'cut', render: () => h(Badge, null, 'Half sun') },
        soil: {
          longText: 'cut',
          render: () => h('a', { href: '#soil', className: 'block truncate' }, texts.spaces),
        },
      }),
    ),
  ),
)
