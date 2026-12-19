import { isValidElement, type ReactNode } from 'react';

/** Slug estilo GitHub para anclas del índice legal (conserva tildes y guiones dobles). */
export function githubHeadingSlug(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s*\u2014\s*/g, '--')
    .replace(/[.!?,;:()[\]{}'"«»""'']/g, '')
    .replace(/\s+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getReactNodeText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(getReactNodeText).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return getReactNodeText(node.props.children);
  }
  return '';
}
