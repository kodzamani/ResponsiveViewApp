/**
 * Single source of truth for every IPC channel name.
 * Shared between main, preload, and renderer.
 */
const IPC_CHANNELS = Object.freeze({
  // Renderer → Main
  NAVIGATE:             'viewport:navigate',
  TOGGLE_VIEWPORT:      'viewport:toggle',
  ADD_VIEWPORT:         'viewport:add',
  REMOVE_VIEWPORT:      'viewport:remove',
  SET_SYNC_ENABLED:     'sync:set-enabled',
  GET_PRESETS:          'viewport:get-presets',
  GET_SYNC_STATE:       'sync:get-state',

  // Main → Renderer
  PRESETS_UPDATED:      'viewport:presets-updated',
  SYNC_STATE_CHANGED:   'sync:state-changed',
  NAVIGATION_ERROR:     'viewport:navigation-error',

  // WebView guest ↔ Main  (through webview preload)
  SCROLL_EVENT:         'sync:scroll-event',
  SCROLL_COMMAND:       'sync:scroll-command',
  INTERACTION_EVENT:    'sync:interaction-event',
  INTERACTION_COMMAND:  'sync:interaction-command',

  // Screenshot
  SCREENSHOT_SELECT_FOLDER: 'screenshot:select-folder',
  SCREENSHOT_SAVE_IMAGE:    'screenshot:save-image',
});

module.exports = IPC_CHANNELS;
