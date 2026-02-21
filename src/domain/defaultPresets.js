const ViewportPreset = require('./ViewportPreset');

/**
 * Factory that returns the built-in set of viewport presets.
 * Each preset mirrors a real device's screen characteristics.
 */
function createDefaultPresets() {
  return [
    new ViewportPreset({
      id: 'iphone-se',
      name: 'iPhone SE',
      width: 375,
      height: 667,
      dpr: 2,
      category: 'mobile',
    }),
    new ViewportPreset({
      id: 'iphone-14',
      name: 'iPhone 14',
      width: 390,
      height: 844,
      dpr: 3,
      category: 'mobile',
    }),
    new ViewportPreset({
      id: 'pixel-7',
      name: 'Pixel 7',
      width: 412,
      height: 915,
      dpr: 2.625,
      category: 'mobile',
    }),
    new ViewportPreset({
      id: 'ipad-mini',
      name: 'iPad Mini',
      width: 768,
      height: 1024,
      dpr: 2,
      category: 'tablet',
    }),
    new ViewportPreset({
      id: 'ipad-pro-11',
      name: 'iPad Pro 11"',
      width: 834,
      height: 1194,
      dpr: 2,
      category: 'tablet',
    }),
    new ViewportPreset({
      id: 'laptop',
      name: 'Laptop',
      width: 1366,
      height: 768,
      dpr: 1,
      category: 'desktop',
    }),
    new ViewportPreset({
      id: 'desktop-hd',
      name: 'Desktop HD',
      width: 1920,
      height: 1080,
      dpr: 1,
      category: 'desktop',
    }),
    new ViewportPreset({
      id: 'wide-qhd',
      name: 'Wide QHD',
      width: 2560,
      height: 1440,
      dpr: 1,
      category: 'desktop',
      enabled: false,
    }),
  ];
}

module.exports = { createDefaultPresets };
