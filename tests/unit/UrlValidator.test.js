const UrlValidator = require('../../src/domain/UrlValidator');

describe('UrlValidator', () => {
  test('normalizes bare hostname to https', () => {
    expect(UrlValidator.normalize('example.com')).toBe('https://example.com/');
  });

  test('preserves existing https', () => {
    expect(UrlValidator.normalize('https://example.com/page')).toBe('https://example.com/page');
  });

  test('preserves existing http', () => {
    expect(UrlValidator.normalize('http://localhost:3000')).toBe('http://localhost:3000/');
  });

  test('returns null for empty input', () => {
    expect(UrlValidator.normalize('')).toBeNull();
    expect(UrlValidator.normalize(null)).toBeNull();
    expect(UrlValidator.normalize(undefined)).toBeNull();
  });

  test('returns null for ftp protocol', () => {
    expect(UrlValidator.normalize('ftp://files.example.com')).toBeNull();
  });

  test('trims whitespace', () => {
    expect(UrlValidator.normalize('  example.com  ')).toBe('https://example.com/');
  });

  test('isValid returns boolean', () => {
    expect(UrlValidator.isValid('example.com')).toBe(true);
    expect(UrlValidator.isValid('')).toBe(false);
  });
});
