import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'
import { readFileSync, statSync } from 'fs'
import { basename, extname } from 'path'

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

export class R2Service {
  private client: S3Client
  private bucket: string
  private publicUrl: string

  constructor(config: R2Config) {
    this.bucket = config.bucket
    this.publicUrl = config.publicUrl || config.endpoint.replace('/r2/', '/r2.dev/')
    
    this.client = new S3Client({
      region: 'auto',
      endpoint: config.endpoint,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey
      }
    })
  }

  async uploadFile(filePath: string, customName?: string): Promise<UploadResult> {
    const fileBuffer = readFileSync(filePath)
    const stats = statSync(filePath)
    const originalName = basename(filePath)
    const ext = extname(filePath)
    
    const timestamp = Date.now()
    const fileName = customName 
      ? `${customName}${ext}` 
      : `${originalName.replace(ext, '')}_${timestamp}${ext}`

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: fileName,
      Body: fileBuffer,
      ContentType: this.getContentType(ext)
    })

    await this.client.send(command)

    const url = `${this.publicUrl}/${fileName}`

    return {
      name: fileName,
      url,
      size: stats.size
    }
  }

  async deleteFile(name: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: name
    })
    await this.client.send(command)
  }

  private getContentType(ext: string): string {
    const types: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.webp': 'image/webp'
    }
    return types[ext.toLowerCase()] || 'application/octet-stream'
  }
}
