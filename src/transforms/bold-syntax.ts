import {
  HTML_PROTECTED,
  MARKDOWN_PROTECTED,
  withProtectedSegments,
} from './protect';

/**
 * Convert `**text**` to `<strong>` before Markdown parsing, so bold text
 * next to parentheses or CJK characters is not left unparsed. Code, link
 * destinations, and raw HTML tags are left untouched.
 */
export function preprocessBoldSyntax(markdown: string): string {
  return withProtectedSegments(markdown, MARKDOWN_PROTECTED, (masked) =>
    masked.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'),
  );
}

/**
 * Convert `**text**` left in the sanitized HTML to `<b>`. Code, preformatted
 * text, styles, and tags (including attribute values) are left untouched.
 */
export function correctUnconvertedBoldSyntax(htmlString: string): string {
  return withProtectedSegments(htmlString, HTML_PROTECTED, (masked) =>
    masked.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'),
  );
}
