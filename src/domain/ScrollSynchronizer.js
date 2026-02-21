/**
 * Proportional scroll synchronization engine.
 *
 * Pure domain logic — receives scroll events and computes the
 * proportional position each viewport should scroll to.
 * The actual dispatching is handled by an injected transport.
 *
 * Design:
 *  - Uses fractional (0‥1) scroll positions so different viewport
 *    heights stay visually aligned.
 *  - Debounce guard prevents echo-loops when a synced viewport
 *    reports back. A viewport that just received a programmatic
 *    scroll is locked out for `lockoutMs`.
 */
class ScrollSynchronizer {
  /**
   * @param {object} opts
   * @param {number} [opts.lockoutMs=80] - Ignore events from a viewport for this many ms after sending it a scroll command.
   */
  constructor({ lockoutMs = 80 } = {}) {
    this._lockoutMs = lockoutMs;
    /** @type {Map<string, number>} viewportId → timestamp of last programmatic scroll */
    this._locks = new Map();
    /** @type {boolean} */
    this._enabled = true;
    /** @type {((targetId: string, fractionX: number, fractionY: number) => void) | null} */
    this._transport = null;
    /** @type {Set<string>} */
    this._viewportIds = new Set();
  }

  /** Register the callback that actually moves a viewport's scroll position */
  setTransport(fn) {
    this._transport = fn;
  }

  addViewport(id) {
    this._viewportIds.add(id);
  }

  removeViewport(id) {
    this._viewportIds.delete(id);
    this._locks.delete(id);
  }

  get enabled() {
    return this._enabled;
  }

  setEnabled(val) {
    this._enabled = !!val;
  }

  /**
   * Called when a viewport scrolls.
   * @param {string} sourceId  - The viewport that scrolled
   * @param {number} fractionX - Horizontal scroll fraction 0‥1
   * @param {number} fractionY - Vertical scroll fraction 0‥1
   */
  handleScroll(sourceId, fractionX, fractionY) {
    if (!this._enabled || !this._transport) return;

    // If this viewport was recently programmatically scrolled, ignore the echo
    const lockTime = this._locks.get(sourceId);
    if (lockTime && Date.now() - lockTime < this._lockoutMs) return;

    for (const id of this._viewportIds) {
      if (id === sourceId) continue;
      this._locks.set(id, Date.now());
      this._transport(id, fractionX, fractionY);
    }
  }

  /**
   * Compute the fractional scroll position from raw values.
   * Utility pure-function — can be used anywhere.
   */
  static computeFraction(scrollPos, scrollMax) {
    if (scrollMax <= 0) return 0;
    return Math.min(1, Math.max(0, scrollPos / scrollMax));
  }

  /**
   * Compute the absolute scroll value from a fraction.
   */
  static computeAbsolute(fraction, scrollMax) {
    return fraction * scrollMax;
  }

  destroy() {
    this._viewportIds.clear();
    this._locks.clear();
    this._transport = null;
  }
}

module.exports = ScrollSynchronizer;
