"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
electron_1.contextBridge.exposeInMainWorld('electronAPI', {
    // 配置相关
    saveConfig: (config) => electron_1.ipcRenderer.invoke('save-config', config),
    getConfig: () => electron_1.ipcRenderer.invoke('get-config'),
    testConnection: (config) => electron_1.ipcRenderer.invoke('test-connection', config),
    // 上传相关
    uploadImage: (filePath, fileName) => electron_1.ipcRenderer.invoke('upload-image', filePath, fileName),
    // 数据库相关
    getUploadRecords: (keyword) => electron_1.ipcRenderer.invoke('get-upload-records', keyword),
    deleteRecord: (id, key) => electron_1.ipcRenderer.invoke('delete-record', id, key),
    // 剪贴板
    copyToClipboard: (text) => electron_1.ipcRenderer.invoke('copy-to-clipboard', text),
});
