import {
  correctUnconvertedBoldSyntax,
  preprocessBoldSyntax,
} from './bold-syntax';

describe('preprocessBoldSyntax', () => {
  test('should convert **text** to <strong>text</strong>', () => {
    expect(preprocessBoldSyntax('**bold**')).toBe('<strong>bold</strong>');
  });

  test('should handle multiple bold segments', () => {
    expect(preprocessBoldSyntax('**a** and **b**')).toBe(
      '<strong>a</strong> and <strong>b</strong>',
    );
  });

  test('should handle bold with parentheses', () => {
    expect(preprocessBoldSyntax('**text(내용)**')).toBe(
      '<strong>text(내용)</strong>',
    );
  });

  test('should not modify text without bold syntax', () => {
    expect(preprocessBoldSyntax('plain text')).toBe('plain text');
  });

  test('should leave inline code spans untouched', () => {
    expect(preprocessBoldSyntax('`a **b** c` and ``x **y** `z` ``')).toBe(
      '`a **b** c` and ``x **y** `z` ``',
    );
  });

  test('should still bold text that contains an inline code span', () => {
    expect(preprocessBoldSyntax('**see `f(**x**)` here**')).toBe(
      '<strong>see `f(**x**)` here</strong>',
    );
  });

  test('should leave fenced code blocks untouched', () => {
    const md = '```py\nf(**kwargs**)\n```\n\n~~~~\n**a**\n~~~~\n\n**b**';

    expect(preprocessBoldSyntax(md)).toBe(
      '```py\nf(**kwargs**)\n```\n\n~~~~\n**a**\n~~~~\n\n<strong>b</strong>',
    );
  });

  test('should leave an unclosed fenced code block untouched to the end', () => {
    expect(preprocessBoldSyntax('**a**\n```\n**b**')).toBe(
      '<strong>a</strong>\n```\n**b**',
    );
  });

  test('should leave link destinations untouched', () => {
    expect(
      preprocessBoldSyntax(
        '[t](https://a.example/**x**) [u](<https://a.example/**y**>) [v](https://a.example/(**z**))',
      ),
    ).toBe(
      '[t](https://a.example/**x**) [u](<https://a.example/**y**>) [v](https://a.example/(**z**))',
    );
  });

  test('should still bold link text and bolded links', () => {
    expect(preprocessBoldSyntax('**[t](https://a.example)**')).toBe(
      '<strong>[t](https://a.example)</strong>',
    );
  });

  test('should process long backtick and tilde runs in linear time', () => {
    const inputs = [
      '`'.repeat(50_000),
      '~'.repeat(50_000),
      '``a'.repeat(20_000),
      '```\n'.repeat(15_000),
      '**'.repeat(25_000),
    ];
    const start = performance.now();

    for (const input of inputs) preprocessBoldSyntax(input);

    expect(performance.now() - start).toBeLessThan(1_000);
  });

  test('should leave raw HTML tags and autolinks untouched', () => {
    expect(
      preprocessBoldSyntax(
        '<a title="**" href="https://a.example">**y</a> <https://a.example/**z**>',
      ),
    ).toBe(
      '<a title="**" href="https://a.example">**y</a> <https://a.example/**z**>',
    );
  });
});

describe('correctUnconvertedBoldSyntax', () => {
  test('should convert remaining **text** to <b>text</b>', () => {
    expect(correctUnconvertedBoldSyntax('**leftover**')).toBe(
      '<b>leftover</b>',
    );
  });

  test('should not modify text without bold syntax', () => {
    expect(correctUnconvertedBoldSyntax('plain text')).toBe('plain text');
  });

  test('should leave code, preformatted text and styles untouched', () => {
    const html =
      '<p><code>**a**</code></p><pre><code class="x">**b**</code></pre><style>/* **c** */</style>';

    expect(correctUnconvertedBoldSyntax(html)).toBe(html);
  });

  test('should leave attribute values untouched', () => {
    expect(
      correctUnconvertedBoldSyntax(
        '<a href="https://a.example/**x**" title="**">**y**</a>',
      ),
    ).toBe('<a href="https://a.example/**x**" title="**"><b>y</b></a>');
  });

  test('should still bold text that spans inline tags', () => {
    expect(correctUnconvertedBoldSyntax('**a <em>b</em> c**')).toBe(
      '<b>a <em>b</em> c</b>',
    );
  });
});
