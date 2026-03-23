import { R2Config, UploadRecord } from './types'

interface IpcResponse<T = any> {
  success: boolean
  data?: T
  error?: string
}

declare global {
  interface Window {
    electronAPI: {
      saveConfig: (config: R2Config) => Promise<IpcResponse<boolean>>
      getConfig: () => Promise<IpcResponse<R2Config>>
      testConnection: (config: R2Config) => Promise<IpcResponse<boolean>>
      uploadImage: (arrayBuffer: ArrayBuffer, fileName: string, contentType: string) => Promise<IpcResponse<UploadRecord>>
      getUploadRecords: (keyword?: string) => Promise<IpcResponse<UploadRecord[]>>
      deleteRecord: (id: number, key: string) => Promise<IpcResponse<boolean>>
      copyToClipboard: (text: string) => Promise<IpcResponse<boolean>>
    }
  }
}

export {}
