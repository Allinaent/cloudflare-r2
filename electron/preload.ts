import { contextBridge, ipcRenderer } from 'electron'

export interface R2Config {
  accessKeyId: string
  secretAccessKey: string
  endpoint: string
  bucket: string
  publicUrl?: string
}

export interface UploadResult {
  name: string
  url: string
  size: number
}

export interface UploadRecord {
  id: number
  name: string
  url: string
  size: number
  uploadTime: number
}

export interface Stats {
  totalFiles: number
  totalSize: number
}

contextBridge.exposeInMainWorld('electronAPI', {
  config: {
    get: (): Promise<R2Config | null> => ipcRenderer.invoke('config:get'),
    save: (config: R2Config): Promise<boolean> => ipcRenderer.invoke('config:save', config),
    has: (): Promise<boolean> => ipcRenderer.invoke('config:has')
  },
  upload: {
    selectFiles: (): Promise<string[]> => ipcRenderer.invoke('upload:selectFiles'),
    upload: (filePath: string, customName?: string): Promise<UploadResult> => 
      ipcRenderer.invoke('upload:upload', filePath, customName),
    copyUrl: (url: string): Promise<boolean> => ipcRenderer.invoke('upload:copyUrl', url)
  },
  records: {
    search: (keyword: string): Promise<UploadRecord[]> => ipcRenderer.invoke('records:search', keyword),
    getAll: (): Promise<UploadRecord[]> => ipcRenderer.invoke('records:getAll'),
    delete: (id: number, name: string): Promise<boolean> => ipcRenderer.invoke('records:delete', id, name),
    getStats: (): Promise<Stats> => ipcRenderer.invoke('records:getStats')
  }
})
