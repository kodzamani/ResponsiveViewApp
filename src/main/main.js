const { app, BrowserWindow, dialog } = require('electron');
const path = require('path');
const ViewportManager = require('../infrastructure/ViewportManager');

let mainWindow = null;
let viewportManager = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1440,
    minHeight: 900,
    title: 'Responsive View',
    autoHideMenuBar: true,
    backgroundColor: '#000',
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'mainPreload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,                    // required for webview tag
      webviewTag: true,                  // enable <webview>
    },
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));

  viewportManager = new ViewportManager(mainWindow, dialog);
  viewportManager.listen();

  mainWindow.on('closed', () => {
    viewportManager.destroy();
    viewportManager = null;
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
