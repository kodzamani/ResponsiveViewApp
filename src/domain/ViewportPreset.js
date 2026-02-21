/**
 * Value object representing a device viewport configuration.
 * Pure domain model — no framework dependencies.
 */
class ViewportPreset {
  /**
   * @param {object} params
   * @param {string} params.id    - Unique identifier (e.g. "iphone-14")
   * @param {string} params.name  - Human-readable name
   * @param {number} params.width - CSS pixel width
   * @param {number} params.height - CSS pixel height
   * @param {number} params.dpr   - Device pixel ratio
   * @param {string} [params.category] - "mobile" | "tablet" | "desktop"
   * @param {boolean} [params.enabled] - Whether the viewport is currently active
   */
  constructor({ id, name, width, height, dpr, category = 'desktop', enabled = true }) {
    if (!id || !name) throw new Error('ViewportPreset requires id and name');
    if (width <= 0 || height <= 0) throw new Error('Dimensions must be positive');
    if (dpr <= 0) throw new Error('DPR must be positive');

    this.id = id;
    this.name = name;
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.category = category;
    this.enabled = enabled;
  }

  /** Returns a new preset with toggled enabled state */
  toggleEnabled() {
    return new ViewportPreset({ ...this, enabled: !this.enabled });
  }

  /** Returns a new preset with updated fields */
  withChanges(overrides) {
    return new ViewportPreset({ ...this, ...overrides });
  }

  /** Device aspect ratio string */
  get aspectRatio() {
    const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
    const d = gcd(this.width, this.height);
    return `${this.width / d}:${this.height / d}`;
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      width: this.width,
      height: this.height,
      dpr: this.dpr,
      category: this.category,
      enabled: this.enabled,
    };
  }
}

module.exports = ViewportPreset;
