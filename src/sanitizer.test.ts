import { JSDOM } from 'jsdom';

import { getWindow, sanitize } from './sanitizer';

describe('getWindow', () => {
  test('should use provided window option', () => {
    const customWindow = new JSDOM('').window;
    const result = getWindow({ window: customWindow });

    expect(result).toBe(customWindow);
  });

  test('should fall back to JSDOM in server environment', () => {
    const result = getWindow();

    expect(result).toBeDefined();
  });

  test('should throw a helpful error when no window and no Node.js module loader', () => {
    const spy = vi
      .spyOn(process, 'getBuiltinModule')
      .mockReturnValue(undefined as never);

    try {
      expect(() => getWindow()).toThrow(/no DOM window available/);
    } finally {
      spy.mockRestore();
    }
  });

  test('should use globalThis.window when available (browser environment)', () => {
    const fakeWindow = new JSDOM('').window;
    const original = globalThis.window;

    // Simulate browser environment
    // @ts-expect-error simulate browser globalThis.window
    globalThis.window = fakeWindow;

    try {
      const result = getWindow();
      expect(result).toBe(fakeWindow);
    } finally {
      if (original === undefined) {
        // @ts-expect-error restore original undefined state
        delete globalThis.window;
      } else {
        globalThis.window = original;
      }
    }
  });
});

describe('sanitize', () => {
  test('should remove script tags', () => {
    const window = new JSDOM('').window;
    const result = sanitize('<script>alert("xss")</script><p>safe</p>', window);

    expect(result).not.toContain('<script>');
    expect(result).toContain('<p>safe</p>');
  });

  test('should keep safe HTML', () => {
    const window = new JSDOM('').window;
    const result = sanitize('<p><strong>bold</strong></p>', window);

    expect(result).toBe('<p><strong>bold</strong></p>');
  });
});

describe('sanitize hardening', () => {
  const window = new JSDOM('').window;

  test('should remove style elements and style attributes by default', () => {
    const result = sanitize(
      '<p>a</p><style>body{display:none}</style><p style="position:fixed;background:url(https://evil.example/t.png)">b</p>',
      window,
    );

    expect(result).toBe('<p>a</p><p>b</p>');
  });

  test('should keep style elements and attributes with allowStyles', () => {
    const html =
      '<p>a</p><style>p{color:red}</style><p style="color:red">b</p>';

    expect(sanitize(html, window, { allowStyles: true })).toBe(html);
  });

  test('should remove form controls but keep their text', () => {
    const result = sanitize(
      '<form action="https://evil.example"><input name="pw" type="password"><textarea>t</textarea><select><option>o</option></select><button>go</button></form><p>after</p>',
      window,
    );

    expect(result).toBe('togo<p>after</p>');
  });

  test('should remove inputs that are not disabled checkboxes', () => {
    expect(
      sanitize(
        '<p><input type="text"><input type="checkbox"><input disabled></p>',
        window,
      ),
    ).toBe('<p></p>');
  });

  test('should keep GFM task-list checkboxes with only their own attributes', () => {
    expect(
      sanitize(
        '<li><input checked="" disabled="" type="checkbox" name="x" formaction="https://evil.example"> a</li>',
        window,
      ),
    ).toBe('<li><input checked="" disabled="" type="checkbox"> a</li>');
  });

  test('should add target and rel to links with linkTargetBlank', () => {
    expect(
      sanitize('<a href="https://a.example">a</a><a>no href</a>', window, {
        linkTargetBlank: true,
      }),
    ).toBe(
      '<a href="https://a.example" target="_blank" rel="noopener noreferrer">a</a><a>no href</a>',
    );
  });

  test('should not add target without linkTargetBlank', () => {
    expect(sanitize('<a href="https://a.example">a</a>', window)).toBe(
      '<a href="https://a.example">a</a>',
    );
  });
});
