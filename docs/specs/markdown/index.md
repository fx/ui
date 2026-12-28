# Markdown for the web

## Overview

The web renderer accepts a string and presents it as [prose](../content/index.md#text-and-overflow).
[Terminal Markdown](../cells/index.md#markdown) has different address and layout rules.

## Requirements

### Markup

The renderer MUST treat HTML as text while recognizing Markdown formatting, including tables, task lists and strikethrough. Headings receive no generated IDs. Tables scroll and discard cells beyond the header width. Task marks indicate completion without editing the source.

#### Scenario: Literal tags

**GIVEN** `<b>**ready**</b>`, **WHEN** the text renders, **THEN** the tags remain visible around the bold word.

### Link destinations

Links MUST be limited to HTTP, HTTPS, mailto, tel and relative destinations. Invalid or unsupported destinations leave the label as content. Bare HTTP and HTTPS URLs, `www.` addresses and email addresses can become links outside code and existing links. Trailing sentence punctuation stays outside.

#### Scenario: Preserve text

**GIVEN** `[notes](file:///notes)` next to a bare web address, **WHEN** the paragraph renders, **THEN** notes has no link and the web address is clickable.

### Image privacy

Images MUST default to links, using alternative text or the address as the label. Enabling `images` permits HTTP, HTTPS and relative image sources. Invalid targets leave alternative text. No nested anchor is introduced inside another link.

#### Scenario: External image

**GIVEN** a valid HTTPS image with alt text, **WHEN** the default renderer displays it, **THEN** the reader sees a link with that text and the renderer issues no image request.

### Application links

Custom patterns MUST match within individual text pieces, respecting existing links, bare addresses, code and image labels. Earlier patterns win overlaps. The address callback receives the match and adjacent context, including source delimiters at formatting boundaries. Empty, whitespace-only or rejected matches stay plain.

#### Scenario: Do not cross formatting

**GIVEN** a pattern matching `BED-12`, **WHEN** the source is `BED-**12**`, **THEN** no custom link spans the two pieces.

### Bounded rendering

The renderer MUST fall back to unformatted text when input exceeds its parsing, nesting or reference expansion limits. The source limit is 100,000 UTF-16 units after removing leading byte order marks. Smaller inputs can also exceed the complexity budget. Generated pattern addresses have a separate 100,000-unit budget. Callers own pattern execution cost.

#### Scenario: Long input

**GIVEN** a paragraph of 100,001 letters followed by a link, **WHEN** the source renders, **THEN** the link syntax stays visible and no link is created.

## References

[API and limits](../../manual/components.md#markdown) · [Renderer tests](../../../src/components/ui/__tests__/markdown.test.tsx) · [Browser tests](../../../tests/browser/markdown.pw.ts)

## Changelog

| Date | Change | Document |
| --- | --- | --- |
| 2026-12-27 | Documented the shipped behaviour in 2.6.0 | — |
