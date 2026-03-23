/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

interface Window {
  electronAPI: {
    getConfig: () => Promise<{
      accessKeyId: string
      endpoint: string
      bucket: string
    } | null>
    saveConfig: (config: {
      accessKeyId: string
      secretAccessKey: string
      endpoint: string
      bucket: string
    }) => Promise<boolean>
    checkConfig: () => Promise<boolean>
    uploadFile: (file: {
      name: string
      data: ArrayBuffer
      customName?: string
    }) => Promise<{ url: string; key: string }>
    searchImages: (keyword: string) => Promise<Array<{
      id: number
      filename: string
      url: string
      uploadedAt: string
      fileSize: number
      key: string
    }>>
    deleteImage: (id: number, key: string) => Promise<boolean>
    copyToClipboard: (text: string) => Promise<boolean>
    getStats: () => Promise<{ totalImages: number; totalSize: number }>
    selectFile: () => Promise<string[]>
  }
}
