import { createElement } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { githubHeadingSlug, getReactNodeText } from '../../utils/markdownHeadingSlug';
import { scrollToLegalHash } from '../../utils/legalScroll';

function makeHeading(level: 1 | 2 | 3 | 4 | 5 | 6): Components['h2'] {
  return ({ children }) => {
    const id = githubHeadingSlug(getReactNodeText(children));
    return createElement(`h${level}`, { id }, children);
  };
}

const components: Components = {
  h1: makeHeading(1),
  h2: makeHeading(2),
  h3: makeHeading(3),
  h4: makeHeading(4),
  h5: makeHeading(5),
  h6: makeHeading(6),
  a: ({ href, children }) => {
    if (!href) return <span>{children}</span>;

    const isExternal = /^https?:\/\//i.test(href);
    if (isExternal) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer">
          {children}
        </a>
      );
    }

    if (href.startsWith('#')) {
      return (
        <a
          href={href}
          onClick={(event) => {
            event.preventDefault();
            scrollToLegalHash(href);
          }}
        >
          {children}
        </a>
      );
    }

    return <a href={href}>{children}</a>;
  },
};

interface LegalMarkdownProps {
  content: string;
}

export function LegalMarkdown({ content }: LegalMarkdownProps) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {content}
    </ReactMarkdown>
  );
}
