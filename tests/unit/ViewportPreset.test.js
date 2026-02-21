const ViewportPreset = require('../../src/domain/ViewportPreset');

describe('ViewportPreset', () => {
  const defaults = {
    id: 'test-device',
    name: 'Test Device',
    width: 375,
    height: 667,
    dpr: 2,
    category: 'mobile',
  };

  test('constructs with valid params', () => {
    const vp = new ViewportPreset(defaults);
    expect(vp.id).toBe('test-device');
    expect(vp.width).toBe(375);
    expect(vp.dpr).toBe(2);
    expect(vp.enabled).toBe(true);
  });

  test('throws on missing id', () => {
    expect(() => new ViewportPreset({ ...defaults, id: '' })).toThrow();
  });

  test('throws on zero width', () => {
    expect(() => new ViewportPreset({ ...defaults, width: 0 })).toThrow();
  });

  test('throws on negative dpr', () => {
    expect(() => new ViewportPreset({ ...defaults, dpr: -1 })).toThrow();
  });

  test('toggleEnabled returns a new instance with flipped flag', () => {
    const vp = new ViewportPreset(defaults);
    const toggled = vp.toggleEnabled();
    expect(toggled.enabled).toBe(false);
    expect(toggled).not.toBe(vp);
    expect(toggled.id).toBe(vp.id);
  });

  test('withChanges returns new instance preserving other fields', () => {
    const vp = new ViewportPreset(defaults);
    const updated = vp.withChanges({ width: 1024 });
    expect(updated.width).toBe(1024);
    expect(updated.height).toBe(667);
    expect(updated.id).toBe('test-device');
  });

  test('aspectRatio computes correctly', () => {
    const vp = new ViewportPreset({ ...defaults, width: 1920, height: 1080 });
    expect(vp.aspectRatio).toBe('16:9');
  });

  test('toJSON returns plain object', () => {
    const vp = new ViewportPreset(defaults);
    const json = vp.toJSON();
    expect(json).toEqual({ ...defaults, enabled: true });
    expect(json).not.toBeInstanceOf(ViewportPreset);
  });
});
