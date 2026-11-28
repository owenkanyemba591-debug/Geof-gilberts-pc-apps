const { app, BrowserWindow, dialog, ipcMain, Menu } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const { fileURLToPath } = require('node:url');

let mainWindow;
let ownerToken;
const settingsPath = () => path.join(app.getPath('userData'), 'settings.json');
const trustedRenderers = new Set([
  path.resolve(__dirname, 'setup.html'),
  path.resolve(__dirname, 'board.html'),
]);

function assertTrustedRenderer(event) {
  try {
    const rendererPath = path.resolve(fileURLToPath(event.senderFrame.url));
    if (trustedRenderers.has(rendererPath)) return;
  } catch {
    // Reject IPC from anything other than the packaged local UI.
  }
  throw new Error('Untrusted desktop window.');
}

function normalizeSiteUrl(value) {
  let url;
  try {
    url = new URL(String(value).trim());
  } catch {
    throw new Error('Enter a valid website address, such as https://your-domain.com.');
  }

  const isLocalDevelopment = url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !isLocalDevelopment) || url.username || url.password) {
    throw new Error('Use an HTTPS website address. HTTP is allowed only for localhost development.');
  }
  return url.origin;
}

async function readSiteUrl() {
  try {
    const saved = JSON.parse(await fs.readFile(settingsPath(), 'utf8'));
    return normalizeSiteUrl(saved.siteUrl);
  } catch {
    return '';
  }
}

function openSetupWindow() {
  if (mainWindow) {
    mainWindow.close();
  }

  const window = new BrowserWindow({
    width: 680,
    height: 620,
    minWidth: 520,
    minHeight: 520,
    backgroundColor: '#f7f8f6',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow = window;

  window.on('closed', () => {
    if (mainWindow === window) mainWindow = null;
  });

  void window.loadFile(path.join(__dirname, 'setup.html'));
}

function openDashboard() {
  if (mainWindow) {
    mainWindow.close();
  }

  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1050,
    minHeight: 700,
    backgroundColor: '#f7f8f6',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow = window;

  window.on('closed', () => {
    if (mainWindow === window) mainWindow = null;
  });

  void window.loadFile(path.join(__dirname, 'board.html'));
}

async function apiRequest(endpoint, options = {}) {
  const siteUrl = await readSiteUrl();
  if (!siteUrl) throw new Error('Set your website address before connecting.');
  const headers = { ...options.headers };
  if (ownerToken) headers.Authorization = `Bearer ${ownerToken}`;

  const response = await fetch(`${siteUrl}/api${endpoint}`, {
    ...options,
    headers,
    signal: AbortSignal.timeout(15000),
  });
  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }
  if (!response.ok) {
    if (response.status === 401) ownerToken = null;
    throw new Error(payload.detail || `The website returned an error (${response.status}).`);
  }
  return payload;
}

ipcMain.handle('desktop:get-site-url', (event) => {
  assertTrustedRenderer(event);
  return readSiteUrl();
});
ipcMain.handle('desktop:save-site-url', async (event, siteUrl) => {
  assertTrustedRenderer(event);
  const normalizedUrl = normalizeSiteUrl(siteUrl);
  await fs.mkdir(app.getPath('userData'), { recursive: true });
  await fs.writeFile(settingsPath(), JSON.stringify({ siteUrl: normalizedUrl }, null, 2), { mode: 0o600 });
  ownerToken = null;
  openDashboard();
  return normalizedUrl;
});
ipcMain.handle('desktop:login', async (event, credentials) => {
  assertTrustedRenderer(event);
  if (typeof credentials?.username !== 'string' || typeof credentials?.password !== 'string') {
    throw new Error('Enter your owner username and password.');
  }
  const result = await apiRequest('/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ username: credentials.username, password: credentials.password }),
  });
  ownerToken = result.access_token;
  if (!ownerToken) throw new Error('The website did not return a valid sign-in session.');
  return { signedIn: true };
});
ipcMain.handle('desktop:analytics', async (event) => {
  assertTrustedRenderer(event);
  if (!ownerToken) throw new Error('Sign in to load private analytics.');
  const [analytics, applications] = await Promise.all([
    apiRequest('/admin/analytics'),
    apiRequest('/admin/applications'),
  ]);
  return {
    analytics,
    applications: applications.filter((application) => application.is_published),
    updatedAt: new Date().toISOString(),
  };
});
ipcMain.handle('desktop:sign-out', (event) => {
  assertTrustedRenderer(event);
  ownerToken = null;
});
ipcMain.handle('desktop:open-settings', (event) => {
  assertTrustedRenderer(event);
  openSetupWindow();
});

Menu.setApplicationMenu(Menu.buildFromTemplate([
  {
    label: 'Geof Gilberts',
    submenu: [
      { label: 'Change website address…', click: openSetupWindow },
      { type: 'separator' },
      { role: 'quit' },
    ],
  },
]));

app.on('window-all-closed', () => app.quit());

app.whenReady().then(async () => {
  app.setAppUserModelId('com.geofgilberts.analyticalboard');
  const siteUrl = await readSiteUrl();
  if (siteUrl) {
    openDashboard();
  } else {
    openSetupWindow();
  }
}).catch((error) => {
  dialog.showErrorBox('Unable to start Geof Gilberts Analytical Board', error.message);
  app.quit();
});