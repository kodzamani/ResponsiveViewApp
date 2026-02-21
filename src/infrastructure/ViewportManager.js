const { ipcMain } = require('electron');
const fs = require('fs').promises;
const path = require('path');
const IPC = require('./ipcChannels');
const ScrollSynchronizer = require('../domain/ScrollSynchronizer');
const UrlValidator = require('../domain/UrlValidator');
const { createDefaultPresets } = require('../domain/defaultPresets');

/**
 * Orchestrates viewport lifecycle and wires IPC between
 * the control UI (renderer) and each <webview> guest.
 *
 * Owns the ScrollSynchronizer but delegates scroll transport
 * to the renderer (which holds the webview DOM elements).
 */
class ViewportManager {
  /** @param {Electron.BrowserWindow} mainWindow */
  constructor(mainWindow, dialog) {
    this._win = mainWindow;
    this._dialog = dialog;
    this._presets = createDefaultPresets();
    this._currentUrl = '';
    this._sync = new ScrollSynchronizer({ lockoutMs: 80 });

    // The transport sends fractional positions back to the renderer
    // which forwards them into each <webview> guest via its preload.
    this._sync.setTransport((targetId, fx, fy) => {
      this._send(IPC.SCROLL_COMMAND, { targetId, fractionX: fx, fractionY: fy });
    });

    // Register every enabled viewport in the synchronizer
    this._presets.filter(p => p.enabled).forEach(p => this._sync.addViewport(p.id));
  }

  /** Start listening to IPC from the renderer. */
  listen() {
    ipcMain.handle(IPC.GET_PRESETS, () => this._presets.map(p => p.toJSON()));
    ipcMain.handle(IPC.GET_SYNC_STATE, () => this._sync.enabled);

    ipcMain.on(IPC.NAVIGATE, (_e, url) => this._onNavigate(url));
    ipcMain.on(IPC.TOGGLE_VIEWPORT, (_e, id) => this._onToggle(id));
    ipcMain.on(IPC.SET_SYNC_ENABLED, (_e, val) => this._onSetSync(val));
    ipcMain.on(IPC.SCROLL_EVENT, (_e, data) => this._onScroll(data));

    ipcMain.handle(IPC.SCREENSHOT_SELECT_FOLDER, () => this._onSelectFolder());
    ipcMain.handle(IPC.SCREENSHOT_SAVE_IMAGE, (_e, data) => this._onSaveImage(data));
  }

  /* ── Private handlers ───────────────────────────────── */

  _onNavigate(rawUrl) {
    const url = UrlValidator.normalize(rawUrl);
    if (!url) {
      this._send(IPC.NAVIGATION_ERROR, 'Invalid URL');
      return;
    }
    this._currentUrl = url;
    // The renderer will pick up the URL and set it on every <webview>.src
    this._send(IPC.PRESETS_UPDATED, {
      presets: this._presets.map(p => p.toJSON()),
      url: this._currentUrl,
    });
  }

  _onToggle(id) {
    this._presets = this._presets.map(p => (p.id === id ? p.toggleEnabled() : p));

    const preset = this._presets.find(p => p.id === id);
    if (preset) {
      if (preset.enabled) this._sync.addViewport(id);
      else this._sync.removeViewport(id);
    }

    this._send(IPC.PRESETS_UPDATED, {
      presets: this._presets.map(p => p.toJSON()),
      url: this._currentUrl,
    });
  }

  _onSetSync(enabled) {
    this._sync.setEnabled(enabled);
    this._send(IPC.SYNC_STATE_CHANGED, enabled);
  }

  _onScroll({ sourceId, fractionX, fractionY }) {
    this._sync.handleScroll(sourceId, fractionX, fractionY);
  }

  /* ── Screenshot handlers ──────────────────────────── */

  async _onSelectFolder() {
    const result = await this._dialog.showOpenDialog(this._win, {
      title: 'Select Screenshot Folder',
      properties: ['openDirectory'],
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    return result.filePaths[0];
  }

  async _onSaveImage({ folderPath, fileName, imageBase64 }) {
    try {
      const filePath = path.join(folderPath, fileName);
      const buffer = Buffer.from(imageBase64, 'base64');
      await fs.writeFile(filePath, buffer);
      return { success: true, filePath };
    } catch (error) {
      console.error('Failed to save screenshot:', error);
      return { success: false, error: error.message };
    }
  }

  /* ── Helpers ────────────────────────────────────────── */

  _send(channel, data) {
    if (!this._win.isDestroyed()) {
      this._win.webContents.send(channel, data);
    }
  }

  destroy() {
    ipcMain.removeAllListeners(IPC.NAVIGATE);
    ipcMain.removeAllListeners(IPC.TOGGLE_VIEWPORT);
    ipcMain.removeAllListeners(IPC.SET_SYNC_ENABLED);
    ipcMain.removeAllListeners(IPC.SCROLL_EVENT);
    ipcMain.removeHandler(IPC.GET_PRESETS);
    ipcMain.removeHandler(IPC.GET_SYNC_STATE);
    ipcMain.removeHandler(IPC.SCREENSHOT_SELECT_FOLDER);
    ipcMain.removeHandler(IPC.SCREENSHOT_SAVE_IMAGE);
    this._sync.destroy();
  }
}

module.exports = ViewportManager;
