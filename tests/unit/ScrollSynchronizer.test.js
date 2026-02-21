const ScrollSynchronizer = require('../../src/domain/ScrollSynchronizer');

describe('ScrollSynchronizer', () => {
  let sync;
  let transported;

  beforeEach(() => {
    transported = [];
    sync = new ScrollSynchronizer({ lockoutMs: 50 });
    sync.setTransport((id, fx, fy) => transported.push({ id, fx, fy }));
    sync.addViewport('mobile');
    sync.addViewport('tablet');
    sync.addViewport('desktop');
  });

  afterEach(() => sync.destroy());

  test('broadcasts scroll to all other viewports', () => {
    sync.handleScroll('mobile', 0.5, 0.3);
    expect(transported).toHaveLength(2);
    expect(transported.map(t => t.id).sort()).toEqual(['desktop', 'tablet']);
    expect(transported[0].fx).toBe(0.5);
    expect(transported[0].fy).toBe(0.3);
  });

  test('does nothing when disabled', () => {
    sync.setEnabled(false);
    sync.handleScroll('mobile', 0.5, 0.3);
    expect(transported).toHaveLength(0);
  });

  test('suppresses echo from recently-scrolled viewport', () => {
    sync.handleScroll('mobile', 0.5, 0.3);
    // tablet was just sent a command — its echo should be ignored
    sync.handleScroll('tablet', 0.5, 0.3);
    // Only the original broadcast should have happened
    expect(transported).toHaveLength(2);
  });

  test('allows scroll from previously locked viewport after lockout expires', (done) => {
    sync.handleScroll('mobile', 0.5, 0.3);
    setTimeout(() => {
      sync.handleScroll('tablet', 0.8, 0.8);
      // Should broadcast to mobile and desktop
      const afterTimeout = transported.filter(t => t.fx === 0.8);
      expect(afterTimeout).toHaveLength(2);
      done();
    }, 60);
  });

  test('removeViewport stops broadcasting to that viewport', () => {
    sync.removeViewport('desktop');
    sync.handleScroll('mobile', 0.5, 0.3);
    expect(transported).toHaveLength(1);
    expect(transported[0].id).toBe('tablet');
  });

  test('computeFraction clamps to 0..1', () => {
    expect(ScrollSynchronizer.computeFraction(0, 0)).toBe(0);
    expect(ScrollSynchronizer.computeFraction(100, 200)).toBe(0.5);
    expect(ScrollSynchronizer.computeFraction(300, 200)).toBe(1);
  });

  test('computeAbsolute converts correctly', () => {
    expect(ScrollSynchronizer.computeAbsolute(0.5, 1000)).toBe(500);
    expect(ScrollSynchronizer.computeAbsolute(0, 1000)).toBe(0);
    expect(ScrollSynchronizer.computeAbsolute(1, 1000)).toBe(1000);
  });
});
