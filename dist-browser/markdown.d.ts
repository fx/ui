import * as react_jsx_runtime from 'react/jsx-runtime';
import * as React from 'react';

interface ProseProps extends React.HTMLAttributes<HTMLDivElement> {
    size?: 'sm' | 'base';
    /** Keep headings at body size so rendered content never outweighs a surrounding header. */
    compactHeadings?: boolean;
    ref?: React.Ref<HTMLDivElement>;
}

interface MarkdownLinkPattern {
    /** Finds every match, with or without the flag `g`. The flag `y` has no effect. */
    pattern: RegExp;
    /**
     * Returns the address for a match. Without one, or with one that a link in the text could not
     * have either, the match stays text. Runs while rendering, so it must not change anything.
     */
    href: (match: RegExpExecArray) => string | null | undefined;
}
interface MarkdownProps extends Omit<ProseProps, 'children' | 'dangerouslySetInnerHTML'> {
    children: string;
    /** Shows images. Otherwise they are links, as loading one tells its host about the reader. */
    images?: boolean;
    /**
     * Makes links of what these find in the text, but not in code, links and images. Where two
     * matches overlap, the earlier pattern counts.
     */
    linkPatterns?: readonly MarkdownLinkPattern[];
}
/** Untrusted Markdown in `Prose`, with tables, task lists, strikethrough and bare links. */
declare function Markdown({ children, images, linkPatterns, ...props }: MarkdownProps): react_jsx_runtime.JSX.Element;

export { Markdown };
export type { MarkdownLinkPattern, MarkdownProps };
