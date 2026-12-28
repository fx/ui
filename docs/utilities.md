<!-- Generated from src/browser/utilities.ts by `bun run utilities`. Do not edit. -->

# Utility classes in the browser stylesheet

The stylesheet of the [browser build](browser-modules.md) is already compiled, so it has a fixed set of utility classes. The classes below are always there. A utility class outside this list is not part of the stylesheet, even if it happens to work because a component uses it today: write a rule in your own stylesheet instead.

`{a,b}` stands for each of its options: `flex-{row,col}` is `flex-row` and `flex-col`. The classes mean the same as in [Tailwind CSS](https://tailwindcss.com/docs), and `sm:`, `md:` and `lg:` apply from its default breakpoints up.

| Group | Classes |
| --- | --- |
| Display | `{block,inline-block,inline,flex,inline-flex,grid,hidden,contents,sr-only}` |
| Flex items | `flex-{row,col,wrap,1,none}`<br>`grow`<br>`shrink-0` |
| Alignment | `items-{start,center,end,baseline,stretch}`<br>`justify-{start,center,end,between}`<br>`self-{start,center,end,stretch}` |
| Grid | `grid-cols-{1,2,3,4,5,6,12}`<br>`col-span-{1,2,3,4,5,6,12,full}` |
| Gap | `{gap,gap-x,gap-y}-{0,1,2,3,4,6,8}` |
| Padding and margin | `{p,px,py,pt,pr,pb,pl}-{0,1,2,3,4,6,8}`<br>`{m,mx,my,mt,mr,mb,ml}-{0,1,2,3,4,6,8,auto}` |
| Size | `{w,h}-{full,auto,fit}`<br>`min-{w,h}-0`<br>`min-h-dvh`<br>`max-w-{xs,sm,md,lg,xl,2xl,4xl,6xl,full,prose}` |
| Overflow and position | `overflow-{auto,hidden,x-auto,y-auto}`<br>`{relative,absolute,sticky}`<br>`inset-0`<br>`top-0` |
| Text | `text-{ui,ui-sm,xs,sm,base,lg,xl,2xl}`<br>`text-{left,center,right}`<br>`font-{normal,medium,semibold,bold}`<br>`font-mono`<br>`tabular-nums`<br>`truncate`<br>`whitespace-{nowrap,pre-wrap}`<br>`break-words` |
| Colour | `text-{foreground,muted-foreground,destructive,success,warning,info}`<br>`bg-{background,card,muted}`<br>`bg-{destructive,success,warning,info}-surface` |
| Border | `border`<br>`border-{t,r,b,l}`<br>`divide-y` |
| Breakpoints | `{sm,md,lg}:{block,flex,grid,hidden,flex-row,flex-col}`<br>`{sm,md,lg}:grid-cols-{1,2,3,4,5,6,12}`<br>`{sm,md,lg}:col-span-{1,2,3,4,5,6,12,full}` |
