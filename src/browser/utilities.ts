/** Utility classes that are always in the browser stylesheet, whether or not a component uses them. */
export interface UtilityGroup {
  title: string
  /** Class names. `{a,b}` stands for each of its options. */
  patterns: readonly string[]
}

export const utilityGroups: readonly UtilityGroup[] = [
  {
    title: 'Display',
    patterns: ['{block,inline-block,inline,flex,inline-flex,grid,hidden,contents,sr-only}'],
  },
  { title: 'Flex items', patterns: ['flex-{row,col,wrap,1,none}', 'grow', 'shrink-0'] },
  {
    title: 'Alignment',
    patterns: [
      'items-{start,center,end,baseline,stretch}',
      'justify-{start,center,end,between}',
      'self-{start,center,end,stretch}',
    ],
  },
  {
    title: 'Grid',
    patterns: ['grid-cols-{1,2,3,4,5,6,12}', 'col-span-{1,2,3,4,5,6,12,full}'],
  },
  { title: 'Gap', patterns: ['{gap,gap-x,gap-y}-{0,1,2,3,4,6,8}'] },
  {
    title: 'Padding and margin',
    patterns: [
      '{p,px,py,pt,pr,pb,pl}-{0,1,2,3,4,6,8}',
      '{m,mx,my,mt,mr,mb,ml}-{0,1,2,3,4,6,8,auto}',
    ],
  },
  {
    title: 'Size',
    patterns: [
      '{w,h}-{full,auto,fit}',
      'min-{w,h}-0',
      'min-h-dvh',
      'max-w-{xs,sm,md,lg,xl,2xl,4xl,6xl,full,prose}',
    ],
  },
  {
    title: 'Overflow and position',
    patterns: [
      'overflow-{auto,hidden,x-auto,y-auto}',
      '{relative,absolute,sticky}',
      'inset-0',
      'top-0',
    ],
  },
  {
    title: 'Text',
    patterns: [
      'text-{ui,ui-sm,xs,sm,base,lg,xl,2xl}',
      'text-{left,center,right}',
      'font-{normal,medium,semibold,bold}',
      'font-mono',
      'tabular-nums',
      'truncate',
      'whitespace-{nowrap,pre-wrap}',
      'break-words',
    ],
  },
  {
    title: 'Colour',
    patterns: [
      'text-{foreground,muted-foreground,destructive,success,warning,info}',
      'bg-{background,card,muted}',
      'bg-{destructive,success,warning,info}-surface',
    ],
  },
  { title: 'Border', patterns: ['border', 'border-{t,r,b,l}', 'divide-y'] },
  {
    title: 'Breakpoints',
    patterns: [
      '{sm,md,lg}:{block,flex,grid,hidden,flex-row,flex-col}',
      '{sm,md,lg}:grid-cols-{1,2,3,4,5,6,12}',
      '{sm,md,lg}:col-span-{1,2,3,4,5,6,12,full}',
    ],
  },
]

/** Every class a pattern stands for. Braces do not nest. */
export function expandPattern(pattern: string): string[] {
  const [, before, options, after] = pattern.match(/^(.*?)\{(.*?)\}(.*)$/) ?? []
  if (options === undefined) return [pattern]
  return options.split(',').flatMap((option) => expandPattern(`${before}${option}${after}`))
}

export function utilityClasses(): string[] {
  return utilityGroups.flatMap(({ patterns }) => patterns.flatMap(expandPattern))
}
