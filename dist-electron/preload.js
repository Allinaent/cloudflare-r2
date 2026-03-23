"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
electron_1.contextBridge.exposeInMainWorld('electronAPI', {
    getConfig: () => electron_1.ipcRenderer.invoke('get-config'),
    saveConfig: (config) => electron_1.ipcRenderer.invoke('save-config', config),
    checkConfig: () => electron_1.ipcRenderer.invoke('check-config'),
    uploadFile: (file) => electron_1.ipcRenderer.invoke('upload-file', file),
    searchImages: (keyword) => electron_1.ipcRenderer.invoke('search-images', keyword),
    deleteImage: (id, key) => electron_1.ipcRenderer.invoke('delete-image', id, key),
    copyToClipboard: (text) => electron_1.ipcRenderer.invoke('copy-to-clipboard', text),
    getStats: () => electron_1.ipcRenderer.invoke('get-stats'),
    selectFile: () => electron_1.ipcRenderer.invoke('select-file'),
});
