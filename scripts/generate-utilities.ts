import { utilityGroups } from '../src/browser/utilities'
import { writeOrCheck } from './generated-files'

function renderDocs(): string {
  return [
    '<!-- Generated from src/browser/utilities.ts by `bun run utilities`. Do not edit. -->',
    '',
    '# Utility classes in the browser stylesheet',
    '',
    'The stylesheet of the [browser build](browser-modules.md) is already compiled, so it has a fixed set of utility classes. The classes below are always there. A utility class outside this list is not part of the stylesheet, even if it happens to work because a component uses it today: write a rule in your own stylesheet instead.',
    '',
    '`{a,b}` stands for each of its options: `flex-{row,col}` is `flex-row` and `flex-col`. The classes mean the same as in [Tailwind CSS](https://tailwindcss.com/docs), and `sm:`, `md:` and `lg:` apply from its default breakpoints up.',
    '',
    '| Group | Classes |',
    '| --- | --- |',
    ...utilityGroups.map(
      ({ title, patterns }) => `| ${title} | ${patterns.map((p) => `\`${p}\``).join('<br>')} |`,
    ),
    '',
  ].join('\n')
}

writeOrCheck({
  source: 'src/browser/utilities.ts',
  command: 'bun run utilities',
  outputs: [['docs/utilities.md', renderDocs()]],
})
