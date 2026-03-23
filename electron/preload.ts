import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  getConfig: () => ipcRenderer.invoke('get-config'),
  saveConfig: (config: { accessKeyId: string; secretAccessKey: string; endpoint: string; bucket: string }) =>
    ipcRenderer.invoke('save-config', config),
  checkConfig: () => ipcRenderer.invoke('check-config'),
  uploadFile: (file: { name: string; data: ArrayBuffer; customName?: string }) =>
    ipcRenderer.invoke('upload-file', file),
  searchImages: (keyword: string) => ipcRenderer.invoke('search-images', keyword),
  deleteImage: (id: number, key: string) => ipcRenderer.invoke('delete-image', id, key),
  copyToClipboard: (text: string) => ipcRenderer.invoke('copy-to-clipboard', text),
  getStats: () => ipcRenderer.invoke('get-stats'),
  selectFile: () => ipcRenderer.invoke('select-file'),
})
