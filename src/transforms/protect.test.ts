import { withProtectedSegments } from './protect';

describe('withProtectedSegments', () => {
  test('should hide matches from the transform and restore them verbatim', () => {
    const result = withProtectedSegments('a [x] b [y]', /\[\w\]/g, (masked) =>
      masked.replaceAll('a', 'A').replaceAll('x', 'X'),
    );

    expect(result).toBe('A [x] b [y]');
  });

  test('should pick a placeholder marker that does not occur in the input', () => {
    const input = ' [x] ';
    const result = withProtectedSegments(input, /\[x\]/g, (masked) => {
      expect(masked).toBe(' 0 ');
      return masked;
    });

    expect(result).toBe(input);
  });
});
