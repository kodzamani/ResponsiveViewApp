const { createDefaultPresets } = require('../../src/domain/defaultPresets');
const ViewportPreset = require('../../src/domain/ViewportPreset');

describe('defaultPresets', () => {
  test('returns an array of ViewportPreset instances', () => {
    const presets = createDefaultPresets();
    expect(Array.isArray(presets)).toBe(true);
    expect(presets.length).toBeGreaterThan(0);
    presets.forEach((p) => expect(p).toBeInstanceOf(ViewportPreset));
  });

  test('each preset has unique id', () => {
    const presets = createDefaultPresets();
    const ids = presets.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('contains mobile, tablet, and desktop categories', () => {
    const presets = createDefaultPresets();
    const categories = new Set(presets.map((p) => p.category));
    expect(categories.has('mobile')).toBe(true);
    expect(categories.has('tablet')).toBe(true);
    expect(categories.has('desktop')).toBe(true);
  });

  test('returns fresh copies each call', () => {
    const a = createDefaultPresets();
    const b = createDefaultPresets();
    expect(a).not.toBe(b);
    expect(a[0]).not.toBe(b[0]);
  });
});
