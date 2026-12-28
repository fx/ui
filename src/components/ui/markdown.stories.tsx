import type { Meta, StoryObj } from '@storybook/react-vite'
import { Markdown } from '../../markdown'
import { Card, CardContent, CardHeader, CardTitle } from './card'

const constructs = `# Fern

Keep it **moist**, but *never* wet. It likes ~~sun~~ shade, see [the shade list](#shade) or https://example.com/ferns. Run \`garden water --plant fern\` to log it.

## Tasks

- [x] Move it into the shade
- [ ] Cut the brown leaves
- Repot it in spring
  1. Take a pot one size larger
  2. Fill it with peat-free soil

## Plan

| Month | Water | Light | Temperature | Fertilizer |
| :-- | --: | :-: | --- | --- |
| January | 100 ml | North window | 15 degrees | None |
| July | 400 ml | Behind the shed | 25 degrees | Every other week |

> It grew from a cutting.
>
> > Of the neighbour's.

\`\`\`sh
garden list --shade
\`\`\`

---

A_very_long_unbroken_identifier_that_should_wrap_instead_of_overflowing_its_container.
`

const meta: Meta<typeof Markdown> = {
  title: 'Complex/Markdown',
  component: Markdown,
  args: { children: constructs, size: 'base', compactHeadings: false, images: false },
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'base'] },
  },
  decorators: [
    (Story) => (
      <div className="max-w-xl">
        <Story />
      </div>
    ),
  ],
}

export default meta
type Story = StoryObj<typeof Markdown>

export const Default: Story = {}

export const SmallCompactHeadings: Story = { args: { size: 'sm', compactHeadings: true } }

/** HTML stays text, and a link needs a harmless scheme. */
export const Untrusted: Story = {
  args: {
    children: `<script>alert('Hello')</script>

A <b onclick="alert('Hello')">bold</b> word, <img src="x" onerror="alert('Hello')"> and an [obfuscated link](&#106;avascript:alert).

![A picture that would tell its host about you](https://example.com/fern.png)`,
  },
}

/** Names of beds become links, but not in code, in other links and in bare addresses. */
export const LinkPatterns: Story = {
  args: {
    children: `Move the fern from BED-12 to **BED-7**, next to the [roses in BED-3](#roses).

- Label it with \`garden label BED-7\`
- Compare https://example.com/beds/BED-12`,
    linkPatterns: [{ pattern: /\bBED-(\d+)\b/, href: ([, number]) => `#bed-${number}` }],
  },
}

/** Only a name that stands alone becomes a link, not one beside emphasis, a link or code. */
export const LinkPatternsAlone: Story = {
  args: {
    children: `The fern is in BED-12, not in *BED-7*, \`old-\`BED-3 or [north](#north)BED-5.`,
    linkPatterns: [
      {
        pattern: /\bBED-(\d+)\b/,
        href: ([, number], { before, after }) =>
          /^\s?$/.test(before) && /^[\s.,]?$/.test(after) ? `#bed-${number}` : null,
      },
    ],
  },
}

/** The picture is Storybook's own. */
export const Images: Story = {
  args: { images: true, children: 'A picture:\n\n![The logo of Storybook](favicon.svg)' },
}

export const OnCard: Story = {
  args: { size: 'sm', compactHeadings: true },
  render: (args) => (
    <Card>
      <CardHeader>
        <CardTitle>Notes</CardTitle>
      </CardHeader>
      <CardContent>
        <Markdown {...args} />
      </CardContent>
    </Card>
  ),
}
