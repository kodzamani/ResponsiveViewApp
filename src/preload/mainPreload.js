/**
 * Preload for the main renderer window.
 * Exposes a safe API on window.electronAPI via contextBridge.
 */
const { contextBridge, ipcRenderer } = require('electron');
const path = require('path');

const webviewPreloadPath = path.join(__dirname, 'webviewPreload.js');
// Convert to file:// URL for <webview> preload attribute
const webviewPreloadUrl = `file://${webviewPreloadPath.replace(/\\/g, '/')}`;

const IPC = {
  // Renderer → Main
  NAVIGATE:             'viewport:navigate',
  TOGGLE_VIEWPORT:      'viewport:toggle',
  SET_SYNC_ENABLED:     'sync:set-enabled',
  GET_PRESETS:          'viewport:get-presets',
  GET_SYNC_STATE:       'sync:get-state',

  // Main → Renderer
  PRESETS_UPDATED:      'viewport:presets-updated',
  SYNC_STATE_CHANGED:   'sync:state-changed',
  NAVIGATION_ERROR:     'viewport:navigation-error',

  // Scroll sync pass-through
  SCROLL_EVENT:         'sync:scroll-event',
  SCROLL_COMMAND:       'sync:scroll-command',

  // Screenshot
  SCREENSHOT_SELECT_FOLDER: 'screenshot:select-folder',
  SCREENSHOT_SAVE_IMAGE:    'screenshot:save-image',
};

contextBridge.exposeInMainWorld('electronAPI', {
  // Paths
  webviewPreloadUrl,

  // Commands
  navigate:        (url)  => ipcRenderer.send(IPC.NAVIGATE, url),
  toggleViewport:  (id)   => ipcRenderer.send(IPC.TOGGLE_VIEWPORT, id),
  setSyncEnabled:  (val)  => ipcRenderer.send(IPC.SET_SYNC_ENABLED, val),
  sendScrollEvent: (data) => ipcRenderer.send(IPC.SCROLL_EVENT, data),

  // Queries
  getPresets:   () => ipcRenderer.invoke(IPC.GET_PRESETS),
  getSyncState: () => ipcRenderer.invoke(IPC.GET_SYNC_STATE),

  // Screenshot
  selectScreenshotFolder: () => ipcRenderer.invoke(IPC.SCREENSHOT_SELECT_FOLDER),
  saveScreenshotImage: (data) => ipcRenderer.invoke(IPC.SCREENSHOT_SAVE_IMAGE, data),

  // Subscriptions (return unsubscribe functions)
  onPresetsUpdated:  (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on(IPC.PRESETS_UPDATED, handler);
    return () => ipcRenderer.removeListener(IPC.PRESETS_UPDATED, handler);
  },
  onSyncStateChanged: (cb) => {
    const handler = (_e, val) => cb(val);
    ipcRenderer.on(IPC.SYNC_STATE_CHANGED, handler);
    return () => ipcRenderer.removeListener(IPC.SYNC_STATE_CHANGED, handler);
  },
  onScrollCommand: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on(IPC.SCROLL_COMMAND, handler);
    return () => ipcRenderer.removeListener(IPC.SCROLL_COMMAND, handler);
  },
  onNavigationError: (cb) => {
    const handler = (_e, msg) => cb(msg);
    ipcRenderer.on(IPC.NAVIGATION_ERROR, handler);
    return () => ipcRenderer.removeListener(IPC.NAVIGATION_ERROR, handler);
  },
});
