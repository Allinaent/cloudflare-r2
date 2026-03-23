"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const path_1 = __importDefault(require("path"));
const electron_store_1 = __importDefault(require("electron-store"));
const client_s3_1 = require("@aws-sdk/client-s3");
const lib_storage_1 = require("@aws-sdk/lib-storage");
const fs_1 = __importDefault(require("fs"));
// 使用 SQLite3 替代 sql.js
const better_sqlite3_1 = __importDefault(require("better-sqlite3"));
let store = null;
let db = null;
let mainWindow = null;
const isDev = process.env.NODE_ENV === 'development' || !electron_1.app.isPackaged;
function initStore() {
    store = new electron_store_1.default({
        name: 'r2-config',
        encryptionKey: 'r2-image-host-secure-key-2024',
    });
}
function initDatabase() {
    const dbPath = path_1.default.join(electron_1.app.getPath('userData'), 'uploads.db');
    db = new better_sqlite3_1.default(dbPath);
    db.exec(`
    CREATE TABLE IF NOT EXISTS uploads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      url TEXT NOT NULL,
      uploadedAt TEXT NOT NULL,
      fileSize INTEGER NOT NULL,
      key TEXT NOT NULL
    )
  `);
}
function createWindow() {
    mainWindow = new electron_1.BrowserWindow({
        width: 1200,
        height: 800,
        minWidth: 900,
        minHeight: 600,
        webPreferences: {
            preload: path_1.default.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
        },
    });
    // 加载页面
    if (isDev) {
        console.log('Loading dev server: http://localhost:3000/');
        mainWindow.loadURL('http://localhost:3000/');
    }
    else {
        const indexPath = path_1.default.join(__dirname, '../dist/index.html');
        console.log('Loading file:', indexPath);
        console.log('File exists:', fs_1.default.existsSync(indexPath));
        mainWindow.loadFile(indexPath);
    }
    // 打开开发者工具以便调试
    mainWindow.webContents.openDevTools();
    mainWindow.on('closed', () => {
        mainWindow = null;
    });
    // 监听加载失败
    mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
        console.error('Failed to load:', errorCode, errorDescription);
    });
}
function getS3Client() {
    if (!store)
        return null;
    const config = store.get('r2Config');
    if (!config || !config.accessKeyId || !config.secretAccessKey || !config.endpoint || !config.bucket) {
        return null;
    }
    return new client_s3_1.S3Client({
        region: 'auto',
        endpoint: config.endpoint,
        credentials: {
            accessKeyId: config.accessKeyId,
            secretAccessKey: config.secretAccessKey,
        },
    });
}
function getPublicUrl(key) {
    if (!store)
        return '';
    const config = store.get('r2Config');
    if (!config)
        return '';
    return `${config.endpoint}/${config.bucket}/${key}`;
}
electron_1.ipcMain.handle('get-config', () => {
    if (!store)
        return null;
    const config = store.get('r2Config');
    if (!config) {
        return null;
    }
    return {
        accessKeyId: config.accessKeyId,
        endpoint: config.endpoint,
        bucket: config.bucket,
    };
});
electron_1.ipcMain.handle('save-config', (_event, config) => {
    if (!store)
        return false;
    store.set('r2Config', config);
    return true;
});
electron_1.ipcMain.handle('check-config', () => {
    if (!store)
        return false;
    const config = store.get('r2Config');
    return !!config;
});
electron_1.ipcMain.handle('upload-file', async (_event, file) => {
    const s3Client = getS3Client();
    if (!store)
        throw new Error('Store not initialized');
    const config = store.get('r2Config');
    if (!s3Client || !config) {
        throw new Error('请先配置 R2');
    }
    const timestamp = Date.now();
    const ext = path_1.default.extname(file.name);
    const baseName = path_1.default.basename(file.name, ext);
    const key = file.customName
        ? `${file.customName}${ext}`
        : `${baseName}_${timestamp}${ext}`;
    try {
        const upload = new lib_storage_1.Upload({
            client: s3Client,
            params: {
                Bucket: config.bucket,
                Key: key,
                Body: Buffer.from(file.data),
                ContentType: `image/${ext.slice(1)}`,
            },
        });
        await upload.done();
        const url = getPublicUrl(key);
        const now = new Date().toISOString();
        if (db) {
            const stmt = db.prepare('INSERT INTO uploads (filename, url, uploadedAt, fileSize, key) VALUES (?, ?, ?, ?, ?)');
            stmt.run(file.customName || `${baseName}_${timestamp}${ext}`, url, now, file.data.byteLength, key);
        }
        return { url, key };
    }
    catch (error) {
        console.error('Upload error:', error);
        throw error;
    }
});
electron_1.ipcMain.handle('search-images', (_event, keyword) => {
    if (!db)
        return [];
    if (keyword) {
        const stmt = db.prepare('SELECT * FROM uploads WHERE filename LIKE ? ORDER BY uploadedAt DESC');
        return stmt.all(`%${keyword}%`);
    }
    else {
        const stmt = db.prepare('SELECT * FROM uploads ORDER BY uploadedAt DESC LIMIT 100');
        return stmt.all();
    }
});
electron_1.ipcMain.handle('delete-image', async (_event, id, key) => {
    const s3Client = getS3Client();
    if (!store)
        throw new Error('Store not initialized');
    const config = store.get('r2Config');
    if (!s3Client || !config) {
        throw new Error('请先配置 R2');
    }
    try {
        await s3Client.send(new client_s3_1.DeleteObjectCommand({
            Bucket: config.bucket,
            Key: key,
        }));
        if (db) {
            const stmt = db.prepare('DELETE FROM uploads WHERE id = ?');
            stmt.run(id);
        }
        return true;
    }
    catch (error) {
        console.error('Delete error:', error);
        throw error;
    }
});
electron_1.ipcMain.handle('copy-to-clipboard', (_event, text) => {
    electron_1.clipboard.writeText(text);
    return true;
});
electron_1.ipcMain.handle('get-stats', () => {
    if (!db)
        return { totalImages: 0, totalSize: 0 };
    const countResult = db.prepare('SELECT COUNT(*) as count FROM uploads').get();
    const sizeResult = db.prepare('SELECT SUM(fileSize) as total FROM uploads').get();
    return {
        totalImages: countResult?.count || 0,
        totalSize: sizeResult?.total || 0,
    };
});
electron_1.ipcMain.handle('select-file', async () => {
    const result = await electron_1.dialog.showOpenDialog({
        properties: ['openFile', 'multiSelections'],
        filters: [
            { name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp'] }
        ]
    });
    if (result.canceled) {
        return [];
    }
    return result.filePaths;
});
electron_1.app.whenReady().then(() => {
    console.log('App is ready');
    console.log('Is Dev:', isDev);
    console.log('UserData path:', electron_1.app.getPath('userData'));
    initStore();
    initDatabase();
    createWindow();
    electron_1.app.on('activate', () => {
        if (electron_1.BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});
electron_1.app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        electron_1.app.quit();
    }
});
