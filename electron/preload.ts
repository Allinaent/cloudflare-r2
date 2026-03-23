import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  // 配置相关
  saveConfig: (config: any) => ipcRenderer.invoke('save-config', config),
  getConfig: () => ipcRenderer.invoke('get-config'),
  testConnection: (config: any) => ipcRenderer.invoke('test-connection', config),
  
  // 上传相关
  uploadImage: (filePath: string, fileName: string) => ipcRenderer.invoke('upload-image', filePath, fileName),
  
  // 数据库相关
  getUploadRecords: (keyword?: string) => ipcRenderer.invoke('get-upload-records', keyword),
  deleteRecord: (id: number, key: string) => ipcRenderer.invoke('delete-record', id, key),
  
  // 剪贴板
  copyToClipboard: (text: string) => ipcRenderer.invoke('copy-to-clipboard', text),
})
