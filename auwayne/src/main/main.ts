import { app, BrowserWindow, dialog } from 'electron';
import path from 'path';
import { initDatabase } from './database';
import { setupIpcHandlers } from './ipc-handlers';
import { startReminderNotifications } from './reminders';

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 640,
    backgroundColor: '#090A0D',
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
    autoHideMenuBar: true,
    title: 'AU-WAY-Ne — The Golden Way to Give Light',
  });

  if (process.env.AUWAYNE_DEV === '1') {
    const loadDevServer = () => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      mainWindow.loadURL('http://localhost:5173').catch(() => {
        setTimeout(loadDevServer, 500);
      });
    };
    loadDevServer();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (process.env.AUWAYNE_DEV === '1' && url.startsWith('http://localhost:5173')) return;
    if (url.startsWith('file://')) return;
    event.preventDefault();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  initDatabase();
  setupIpcHandlers();
  startReminderNotifications();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
}).catch((error: unknown) => {
  const detail = error instanceof Error ? error.message : String(error);
  dialog.showErrorBox('AU-WAY-Ne could not start', `The local database or application failed to initialize.\n\n${detail}`);
  app.quit();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

