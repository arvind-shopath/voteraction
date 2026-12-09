/**
 * Voteraction Desktop App — Electron Main Process
 * Architecture: Spawns local Next.js standalone server → loads localhost
 * Supports full offline mode — all data local, no internet required
 */

const { app, BrowserWindow, ipcMain, dialog, shell, Menu, Tray, nativeImage } = require("electron");
const path = require("path");
const fs = require("fs");
const net = require("net");
const { spawn, execSync } = require("child_process");

// ─── Configuration ────────────────────────────────────────────────────────────
const PORT = 3005;
const SERVER_URL = `http://127.0.0.1:${PORT}`;
const VPS_URL = "https://voteraction.thefreelance.in";
const isDev = process.env.NODE_ENV === "development" || !app.isPackaged;
const userDataPath = app.getPath("userData");
const appPath = isDev
    ? path.join(__dirname, "..")
    : path.join(process.resourcesPath, "app");

// ─── State ────────────────────────────────────────────────────────────────────
let mainWindow = null;
let splashWindow = null;
let tray = null;
let nextServerProcess = null;
let isServerReady = false;
let useLocalServer = false; // Connect to live VPS with Service Worker + IndexedDB offline caching

// ─── Helpers ──────────────────────────────────────────────────────────────────
function log(msg) {
    const ts = new Date().toISOString().slice(11, 23);
    console.log(`[${ts}] ${msg}`);
}

function isPortFree(port) {
    return new Promise((resolve) => {
        const server = net.createServer();
        server.once("error", () => resolve(false));
        server.once("listening", () => { server.close(); resolve(true); });
        server.listen(port);
    });
}

function waitForPort(port, maxMs = 60000) {
    return new Promise((resolve, reject) => {
        const start = Date.now();
        const check = () => {
            const client = net.createConnection({ port, host: "127.0.0.1" }, () => {
                client.destroy();
                resolve(true);
            });
            client.on("error", () => {
                if (Date.now() - start > maxMs) {
                    reject(new Error(`Port ${port} not ready after ${maxMs}ms`));
                } else {
                    setTimeout(check, 400);
                }
            });
        };
        check();
    });
}

async function checkInternet() {
    return new Promise((resolve) => {
        const client = net.createConnection({ host: "8.8.8.8", port: 53, timeout: 3000 });
        client.on("connect", () => { client.destroy(); resolve(true); });
        client.on("error", () => resolve(false));
        client.on("timeout", () => { client.destroy(); resolve(false); });
    });
}

// ─── Local Next.js Server ─────────────────────────────────────────────────────
async function startLocalServer() {
    const standaloneServer = isDev
        ? null
        : path.join(appPath, ".next", "standalone", "server.js");
    const standaloneExists = standaloneServer && fs.existsSync(standaloneServer);

    if (!standaloneExists && !isDev) {
        log("Standalone server not found — falling back to VPS");
        return false;
    }

    // Set environment for local Next.js
    const localDbPath = path.join(userDataPath, "voteraction.db");
    const masterDbPath = isDev
        ? path.join(appPath, "prisma", "dev.db")
        : path.join(appPath, "prisma", "dev.db");

    // Copy DB from app bundle to userData on first run
    if (!fs.existsSync(localDbPath) && fs.existsSync(masterDbPath)) {
        log("First run — copying database to userData...");
        fs.copyFileSync(masterDbPath, localDbPath);
        log(`Database copied: ${localDbPath}`);
    }

    const env = {
        ...process.env,
        PORT: String(PORT),
        HOSTNAME: "127.0.0.1",
        DATABASE_URL: `file:${localDbPath}`,
        NEXTAUTH_URL: SERVER_URL,
        NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET || "voteraction-offline-secret-key-2024",
        NODE_ENV: "production",
    };

    // Load .env.local if exists
    const envFile = path.join(appPath, ".env");
    if (fs.existsSync(envFile)) {
        fs.readFileSync(envFile, "utf8").split("\n").forEach((line) => {
            const [k, ...v] = line.split("=");
            if (k && v.length && !env[k.trim()]) env[k.trim()] = v.join("=").trim();
        });
    }

    log("Starting local Next.js server...");

    if (isDev) {
        // Dev mode: use npm run start
        nextServerProcess = spawn("npm", ["run", "start"], {
            cwd: appPath, env, shell: true,
            stdio: ["ignore", "pipe", "pipe"]
        });
    } else {
        // Production: run standalone server.js
        nextServerProcess = spawn(process.execPath, [standaloneServer], {
            cwd: path.dirname(standaloneServer), env,
            stdio: ["ignore", "pipe", "pipe"]
        });
    }

    nextServerProcess.stdout?.on("data", (d) => log(`[Next] ${d.toString().trim()}`));
    nextServerProcess.stderr?.on("data", (d) => log(`[Next ERR] ${d.toString().trim()}`));
    nextServerProcess.on("exit", (code) => {
        log(`[Next] Server exited with code ${code}`);
        isServerReady = false;
    });

    try {
        await waitForPort(PORT, 90000);
        isServerReady = true;
        useLocalServer = true;
        log(`Local server ready at ${SERVER_URL}`);
        return true;
    } catch (e) {
        log(`Local server failed to start: ${e.message}`);
        return false;
    }
}

// ─── Splash Screen ────────────────────────────────────────────────────────────
function createSplashWindow() {
    splashWindow = new BrowserWindow({
        width: 480,
        height: 320,
        frame: false,
        transparent: true,
        alwaysOnTop: true,
        center: true,
        resizable: false,
        webPreferences: { nodeIntegration: false }
    });
    const splashPath = path.join(__dirname, "splash.html");
    if (fs.existsSync(splashPath)) {
        splashWindow.loadFile(splashPath);
    } else {
        splashWindow.loadURL(`data:text/html,<html style="background:#1E3A8A;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;border-radius:12px"><div style="text-align:center;color:white;font-family:sans-serif"><div style="font-size:48px;margin-bottom:12px">🗳️</div><h2 style="margin:0 0 8px">Voteraction</h2><p style="opacity:0.8;margin:0;font-size:13px">ऐप लोड हो रही है...</p></div></html>`);
    }
}

// ─── Main Window ──────────────────────────────────────────────────────────────
function createMainWindow() {
    mainWindow = new BrowserWindow({
        width: 1366,
        height: 768,
        minWidth: 800,
        minHeight: 600,
        show: false,
        title: "Voteraction",
        autoHideMenuBar: true,
        backgroundColor: "#F8FAFC",
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, "preload.js"),
            webSecurity: true,
            devTools: true
        }
    });

    mainWindow.setMenuBarVisibility(false);
    mainWindow.setMenu(null);

    // Set standard browser User-Agent to prevent Next.js hydration issues
    mainWindow.webContents.setUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36 Voteraction/1.0.0");

    // Set app icon if exists
    const iconPath = path.join(isDev ? path.join(__dirname, "..") : appPath, "public", "icon.png");
    if (fs.existsSync(iconPath)) {
        try { mainWindow.setIcon(nativeImage.createFromPath(iconPath)); } catch {}
    }

    // Load URL
    const loadUrl = useLocalServer ? SERVER_URL : VPS_URL;
    log(`Loading: ${loadUrl}`);
    mainWindow.loadURL(loadUrl);

    mainWindow.once("ready-to-show", () => {
        if (splashWindow && !splashWindow.isDestroyed()) {
            splashWindow.destroy();
            splashWindow = null;
        }
        mainWindow.show();
        mainWindow.focus();
    });

    mainWindow.webContents.on("render-process-gone", () => {
        log("Render process gone — reloading window...");
        mainWindow?.reload();
    });

    let recoveryInterval = null;

    function startBackgroundServerRecovery() {
        if (recoveryInterval) return;
        log("Starting background VPS recovery polling...");
        recoveryInterval = setInterval(async () => {
            try {
                const response = await fetch(`${VPS_URL}/api/ping`, { method: 'HEAD', cache: 'no-store' });
                if (response.ok) {
                    log("VPS is back online! Restoring live window...");
                    clearInterval(recoveryInterval);
                    recoveryInterval = null;
                    if (mainWindow) {
                        mainWindow.loadURL(VPS_URL);
                    }
                }
            } catch (e) {
                // VPS still rebuilding/restarting
            }
        }, 3000);
    }

    // Intercept HTTP Server Errors (500, 502, 503, 504) on main frame navigation
    mainWindow.webContents.session.webRequest.onHeadersReceived(
        { urls: ["*://*/*"] },
        (details, callback) => {
            if (details.resourceType === "mainFrame" && details.statusCode >= 500) {
                log(`[Electron] Server error ${details.statusCode} intercepted on ${details.url}. Activating offline page...`);
                setTimeout(() => {
                    showOfflinePage();
                    startBackgroundServerRecovery();
                }, 50);
            }
            callback({ responseHeaders: details.responseHeaders });
        }
    );

    // Handle load failures
    mainWindow.webContents.on("did-fail-load", async (event, code, desc, url) => {
        if (code === -3) return; // User aborted / redirected
        log(`Load failed (${code}: ${desc}) on ${url}. Activating offline recovery...`);
        showOfflinePage();
        startBackgroundServerRecovery();
    });

    mainWindow.on("closed", () => { 
        if (recoveryInterval) {
            clearInterval(recoveryInterval);
            recoveryInterval = null;
        }
        mainWindow = null; 
    });

    // Open external links in system browser
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        if (!url.startsWith(SERVER_URL) && !url.startsWith(VPS_URL)) {
            shell.openExternal(url);
            return { action: "deny" };
        }
        return { action: "allow" };
    });

    // Custom menu
    buildMenu();
}

function showOfflinePage() {
    if (!mainWindow) return;
    const offlinePath = path.join(__dirname, "offline.html");
    if (fs.existsSync(offlinePath)) {
        mainWindow.loadFile(offlinePath);
    } else {
        mainWindow.loadURL(`data:text/html,<html style="background:#1E3A8A;color:white;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0"><div style="text-align:center"><div style="font-size:64px">📵</div><h2>सर्वर से कनेक्ट नहीं हो सका</h2><p style="opacity:0.7">इंटरनेट कनेक्शन जांचें या ऐप पुनः खोलें</p><button onclick="location.reload()" style="margin-top:16px;padding:12px 24px;background:white;color:#1E3A8A;border:none;border-radius:8px;font-size:16px;cursor:pointer;font-weight:700">🔄 पुनः प्रयास</button></div></html>`);
    }
}

// ─── IPC Handlers ─────────────────────────────────────────────────────────────
ipcMain.handle("check-connectivity", async () => {
    const online = await checkInternet();
    return { online, serverUrl: useLocalServer ? SERVER_URL : VPS_URL, useLocalServer };
});

ipcMain.handle("get-version", () => app.getVersion());

ipcMain.on("reload-window", () => {
    if (mainWindow) {
        const loadUrl = useLocalServer ? SERVER_URL : VPS_URL;
        mainWindow.loadURL(loadUrl);
    }
});

// ─── Menu ─────────────────────────────────────────────────────────────────────
function buildMenu() {
    Menu.setApplicationMenu(null);
}

// ─── OTA Auto Updater ────────────────────────────────────────────────────────
async function checkForOTAUpdates() {
    try {
        const isOnline = await checkInternet();
        if (!isOnline) return;

        log("Checking for OTA updates from server...");
        const res = await fetch(`${VPS_URL}/api/apps/check-update?platform=win&version=${app.getVersion()}`);
        if (res.ok) {
            const data = await res.json();
            if (data.hasUpdate) {
                log(`OTA Update available: ${data.latestVersion}`);
                if (mainWindow) {
                    mainWindow.webContents.send("ota-update-available", data);
                }
            }
        }
    } catch (e) {
        log(`OTA update check failed: ${e.message}`);
    }
}

// ─── App Lifecycle ────────────────────────────────────────────────────────────
app.whenReady().then(async () => {
    log("App ready. Starting...");
    createSplashWindow();

    // Try local server first if packaged, or if VPS is unreachable
    if (!isDev) {
        log("Packaged app — starting local Next.js server...");
        await startLocalServer();
    } else {
        // Dev mode: try to connect to already running Next.js dev server
        const free = await isPortFree(PORT);
        if (!free) {
            log(`Dev server already running on :${PORT}`);
            isServerReady = true;
            useLocalServer = true;
        } else {
            log("No dev server running — will use VPS");
        }
    }

    createMainWindow();

    // Trigger initial OTA update check
    setTimeout(checkForOTAUpdates, 10000);
    // Periodically check every 30 minutes
    setInterval(checkForOTAUpdates, 30 * 60 * 1000);

    app.on("activate", () => {
        if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
    });
});

app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", () => {
    log("App quitting — stopping local server...");
    if (nextServerProcess) {
        try { nextServerProcess.kill("SIGTERM"); } catch {}
    }
});

// Handle squirrel events (Windows installer)
try {
    if (require("electron-squirrel-startup")) app.quit();
} catch (e) {
    // Ignore in NSIS package
}
