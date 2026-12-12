const { app, BrowserWindow, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { prepareDatabase } = require('./database');

let mainWindow;

// Copy the starter database on first run, back up the real one on later runs,
// and point Prisma at it. Returns false (after telling the user) when the app
// cannot safely start.
function setupDatabase() {
  const templatePaths = app.isPackaged
    ? [path.join(process.resourcesPath, 'prisma', 'prod.db')]
    : [path.join(app.getAppPath(), 'prisma', 'prod.db')];

  let result;
  try {
    result = prepareDatabase({
      userDataPath: app.getPath('userData'),
      templatePaths,
      appVersion: app.getVersion(),
    });
  } catch (err) {
    result = { ok: false, error: `The database could not be prepared: ${err.message}` };
  }

  if (!result.ok) {
    dialog.showErrorBox('Project Ledger cannot start', result.error);
    return false;
  }

  for (const backup of result.backups) console.log('Backed up database to', backup);
  process.env.DATABASE_URL = `file:${result.dbPath}`;
  return true;
}

// Keep the window on the app itself: links to other sites open in the
// default browser, and nothing can open new Electron windows.
function lockDownNavigation(window, appOrigin) {
  const openOutside = (url) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
  };
  window.webContents.setWindowOpenHandler(({ url }) => {
    openOutside(url);
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event, url) => {
    if (appOrigin() && url.startsWith(appOrigin())) return;
    event.preventDefault();
    openOutside(url);
  });
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    }
  });

  mainWindow.removeMenu(); // Remove default menu for a cleaner look

  let appOrigin = null;
  lockDownNavigation(mainWindow, () => appOrigin);

  // Start the Next.js custom server
  const dev = !app.isPackaged;
  const dir = app.getAppPath();
  const nextApp = next({ dev, dir });
  const handle = nextApp.getRequestHandler();

  try {
    await nextApp.prepare();

    const server = createServer((req, res) => {
      const parsedUrl = parse(req.url, true);
      handle(req, res, parsedUrl);
    });

    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      appOrigin = `http://127.0.0.1:${port}`;
      console.log(`Next.js server listening on http://127.0.0.1:${port}`);
      mainWindow.loadURL(`http://127.0.0.1:${port}`);
    });
  } catch (err) {
    console.error('Error starting Next.js server:', err);
  }

  mainWindow.on('closed', function () {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  if (!setupDatabase()) {
    app.quit();
    return;
  }
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});
