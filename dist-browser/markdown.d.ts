import * as react_jsx_runtime from 'react/jsx-runtime';
import * as React from 'react';

interface ProseProps extends React.HTMLAttributes<HTMLDivElement> {
    size?: 'sm' | 'base';
    /** Keep headings at body size so rendered content never outweighs a surrounding header. */
    compactHeadings?: boolean;
    ref?: React.Ref<HTMLDivElement>;
}

interface MarkdownProps extends Omit<ProseProps, 'children' | 'dangerouslySetInnerHTML'> {
    children: string;
    /** Shows images. Otherwise they are links, as loading one tells its host about the reader. */
    images?: boolean;
}
/** Untrusted Markdown in `Prose`, with tables, task lists, strikethrough and bare links. */
declare function Markdown({ children, images, ...props }: MarkdownProps): react_jsx_runtime.JSX.Element;

export { Markdown };
export type { MarkdownProps };
