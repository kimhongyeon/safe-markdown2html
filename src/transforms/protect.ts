/**
 * Markdown segments whose `**` must stay literal: fenced code blocks, inline
 * code spans, link destinations, and raw HTML tags / autolinks.
 *
 * Backtick/tilde runs are captured whole (`(?<!`)` and the `(?=(...))\1`
 * atomic-group idiom), so a long run is never retried at every shorter
 * length; without that, a line of backticks takes quadratic time.
 */
export const MARKDOWN_PROTECTED =
  /^ {0,3}(?=((`|~)\2{2,}))\1[^\n]*\n[\s\S]*?(?:^ {0,3}\1\2*[ \t]*$|(?![\s\S]))|(?<!`)(`+)(?!`)(?:(?!\n[ \t]*\n)[\s\S])*?[^`]\3(?!`)|\]\(\s*(?:<[^>\n]*>|(?:[^\s()\\]|\\.|\((?:[^\s()\\]|\\.)*\))*)|<\/?[A-Za-z][^<>\n]*>/gm;

/**
 * HTML segments whose `**` must stay literal: code, preformatted text, styles,
 * and every tag (so attribute values are never touched).
 */
export const HTML_PROTECTED =
  /<(pre|code|style)\b[^>]*>[\s\S]*?<\/\1>|<[^>]*>/gi;

/**
 * Apply `transform` to `input` with every `pattern` match replaced by an
 * opaque placeholder, then restore the matches verbatim. A match may still
 * end up wrapped by the transform's output, but its contents never change.
 */
export function withProtectedSegments(
  input: string,
  pattern: RegExp,
  transform: (masked: string) => string,
): string {
  let code = 0xe000;
  while (input.includes(String.fromCharCode(code))) code++;
  const marker = String.fromCharCode(code);

  const saved: string[] = [];
  const masked = input.replace(pattern, (match) => {
    saved.push(match);
    return `${marker}${saved.length - 1}${marker}`;
  });

  return transform(masked).replace(
    new RegExp(`${marker}(\\d+)${marker}`, 'g'),
    (_match, index: string) => saved[Number(index)]!,
  );
}
