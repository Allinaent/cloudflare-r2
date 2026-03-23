export interface R2Config {
  accessKeyId: string
  secretAccessKey: string
  endpoint: string
  bucket: string
  customDomain?: string
}

export interface UploadRecord {
  id: number
  fileName: string
  url: string
  uploadTime: string
  fileSize: number
  key: string
}

export interface UploadProgress {
  loaded: number
  total: number
  percentage: number
}
