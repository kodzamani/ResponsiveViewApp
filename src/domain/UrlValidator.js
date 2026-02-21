/**
 * URL validation and normalization — pure domain utility.
 */
class UrlValidator {
  static ALLOWED_PROTOCOLS = ['http:', 'https:'];

  /**
   * Returns a normalised URL string or null if invalid.
   * Automatically prepends https:// when the user omits a protocol.
   */
  static normalize(input) {
    if (!input || typeof input !== 'string') return null;
    let raw = input.trim();
    if (!raw) return null;

    // Reject URLs that already have a disallowed protocol
    if (/^[a-z][a-z0-9+\-.]*:\/\//i.test(raw) && !/^https?:\/\//i.test(raw)) {
      return null;
    }

    // If the user typed something like "example.com", add protocol
    if (!/^https?:\/\//i.test(raw)) {
      raw = `https://${raw}`;
    }

    try {
      const url = new URL(raw);
      if (!UrlValidator.ALLOWED_PROTOCOLS.includes(url.protocol)) return null;
      return url.toString();
    } catch {
      return null;
    }
  }

  static isValid(input) {
    return UrlValidator.normalize(input) !== null;
  }
}

module.exports = UrlValidator;
