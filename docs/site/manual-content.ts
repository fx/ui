const files = import.meta.glob<string>(
  ['../manual/*.md', '../{browser-modules,cells,tokens,utilities,web-faces}.md'],
  {
    eager: true,
    import: 'default',
    query: '?raw',
  },
)

export function readManual(file: string) {
  return files[`../${file.slice('docs/'.length)}`]
}
