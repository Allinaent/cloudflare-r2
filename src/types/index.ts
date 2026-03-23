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

declare global {
  interface Window {
    electronAPI: {
      config: {
        get: () => Promise<R2Config | null>
        save: (config: R2Config) => Promise<boolean>
        has: () => Promise<boolean>
      }
      upload: {
        selectFiles: () => Promise<string[]>
        upload: (filePath: string, customName?: string) => Promise<UploadResult>
        copyUrl: (url: string) => Promise<boolean>
      }
      records: {
        search: (keyword: string) => Promise<UploadRecord[]>
        getAll: () => Promise<UploadRecord[]>
        delete: (id: number, name: string) => Promise<boolean>
        getStats: () => Promise<Stats>
      }
    }
  }
}

export {}
