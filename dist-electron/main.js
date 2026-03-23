"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const path_1 = __importDefault(require("path"));
const configService_1 = require("./services/configService");
const r2Service_1 = require("./services/r2Service");
const databaseService_1 = require("./services/databaseService");
let mainWindow = null;
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    electron_1.dialog.showErrorBox('应用错误', `未捕获的异常: ${error.message}`);
});
process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
function createWindow() {
    console.log('Creating main window...');
    try {
        mainWindow = new electron_1.BrowserWindow({
            width: 1200,
            height: 800,
            title: 'R2 图床客户端',
            webPreferences: {
                preload: path_1.default.join(__dirname, 'preload.js'),
                nodeIntegration: false,
                contextIsolation: true,
                sandbox: false,
                webSecurity: true,
            },
            show: false,
        });
        mainWindow.once('ready-to-show', () => {
            console.log('Window ready to show');
            mainWindow?.show();
        });
        const devServerUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';
        console.log('Loading URL:', devServerUrl);
        mainWindow.loadURL(devServerUrl).catch((err) => {
            console.error('Failed to load URL:', err);
            electron_1.dialog.showErrorBox('加载失败', `无法加载页面: ${err.message}\n请确保 Vite 开发服务器已启动`);
        });
        mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
            console.error('did-fail-load:', errorCode, errorDescription);
        });
        mainWindow.on('closed', () => {
            mainWindow = null;
        });
        // 打开开发者工具便于调试
        // mainWindow.webContents.openDevTools()
    }
    catch (error) {
        console.error('Failed to create window:', error);
        electron_1.dialog.showErrorBox('窗口创建失败', error.message);
    }
}
function registerIpcHandlers() {
    console.log('Registering IPC handlers...');
    electron_1.ipcMain.handle('save-config', async (_, config) => {
        try {
            (0, configService_1.saveConfig)(config);
            return { success: true };
        }
        catch (error) {
            return { success: false, error: error.message };
        }
    });
    electron_1.ipcMain.handle('get-config', async () => {
        try {
            return { success: true, data: (0, configService_1.getConfig)() };
        }
        catch (error) {
            return { success: false, error: error.message };
        }
    });
    electron_1.ipcMain.handle('test-connection', async (_, config) => {
        try {
            const result = await (0, r2Service_1.testConnection)(config);
            return { success: true, data: result };
        }
        catch (error) {
            return { success: false, error: error.message };
        }
    });
    electron_1.ipcMain.handle('upload-image', async (_, arrayBuffer, fileName, contentType) => {
        try {
            const buffer = Buffer.from(arrayBuffer);
            const result = await (0, r2Service_1.uploadImage)(buffer, fileName, contentType);
            return { success: true, data: result };
        }
        catch (error) {
            return { success: false, error: error.message };
        }
    });
    electron_1.ipcMain.handle('get-upload-records', async (_, keyword) => {
        try {
            const result = (0, databaseService_1.getRecords)(keyword);
            return { success: true, data: result };
        }
        catch (error) {
            return { success: false, error: error.message };
        }
    });
    electron_1.ipcMain.handle('delete-record', async (_, id, key) => {
        try {
            await (0, r2Service_1.deleteImage)(key);
            (0, databaseService_1.deleteRecord)(id);
            return { success: true };
        }
        catch (error) {
            return { success: false, error: error.message };
        }
    });
    electron_1.ipcMain.handle('copy-to-clipboard', async (_, text) => {
        try {
            electron_1.clipboard.writeText(text);
            return { success: true };
        }
        catch (error) {
            return { success: false, error: error.message };
        }
    });
    console.log('IPC handlers registered successfully');
}
electron_1.app.whenReady().then(() => {
    console.log('App is ready!');
    try {
        registerIpcHandlers();
        createWindow();
    }
    catch (error) {
        console.error('Error during initialization:', error);
    }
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
electron_1.app.on('ready', () => {
    console.log('App ready event fired');
});
