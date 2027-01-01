const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

let mainWindow = null;

function getDataFilePath() {
  return path.join(app.getPath('userData'), 'betterme-data.json');
}

function getConfigFilePath() {
  return path.join(app.getPath('userData'), 'supabase-config.json');
}

function readJsonFile(filePath, fallback) {
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('Failed to read JSON:', filePath, err);
  }
  return fallback;
}

function writeJsonFile(filePath, data) {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmp = filePath + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmp, filePath);
    return { ok: true };
  } catch (err) {
    console.error('Failed to write JSON:', filePath, err);
    return { ok: false, error: String(err) };
  }
}

function createWindow() {
  const iconPath = path.join(__dirname, '..', 'build', 'icon.ico');
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1080,
    minHeight: 700,
    title: 'BetterMe',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: '#f1f5f9',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.handle('betterme:loadData', () => {
  return readJsonFile(getDataFilePath(), null);
});

ipcMain.handle('betterme:saveData', (_evt, data) => {
  return writeJsonFile(getDataFilePath(), data);
});

ipcMain.handle('betterme:getDataPath', () => {
  return getDataFilePath();
});

ipcMain.handle('betterme:loadSupabaseConfig', () => {
  return readJsonFile(getConfigFilePath(), { url: '', anonKey: '' });
});

ipcMain.handle('betterme:saveSupabaseConfig', (_evt, config) => {
  return writeJsonFile(getConfigFilePath(), config);
});

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
