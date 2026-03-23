import { S3Client, PutObjectCommand, DeleteObjectCommand, HeadBucketCommand } from '@aws-sdk/client-s3'
import { R2Config, UploadRecord } from '../types'
import { getConfig } from './configService'
import { insertRecord } from './databaseService'

let s3Client: S3Client | null = null

const initS3Client = (config?: R2Config) => {
  const r2Config = config || getConfig()
  
  s3Client = new S3Client({
    region: 'auto',
    endpoint: r2Config.endpoint,
    credentials: {
      accessKeyId: r2Config.accessKeyId,
      secretAccessKey: r2Config.secretAccessKey,
    },
  })
}

export const testConnection = async (config: R2Config): Promise<boolean> => {
  try {
    const testClient = new S3Client({
      region: 'auto',
      endpoint: config.endpoint,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    })
    
    const command = new HeadBucketCommand({ Bucket: config.bucket })
    await testClient.send(command)
    return true
  } catch (error) {
    console.error('Connection test failed:', error)
    return false
  }
}

export const uploadImage = async (
  fileBuffer: Buffer,
  fileName: string,
  contentType: string
): Promise<UploadRecord> => {
  if (!s3Client) initS3Client()
  
  const config = getConfig()
  const key = `uploads/${Date.now()}_${fileName}`
  
  const command = new PutObjectCommand({
    Bucket: config.bucket,
    Key: key,
    Body: fileBuffer,
    ContentType: contentType,
    CacheControl: 'public, max-age=31536000',
  })
  
  await s3Client!.send(command)
  
  let url: string
  if (config.customDomain) {
    url = `${config.customDomain}/${key}`
  } else {
    const endpointUrl = new URL(config.endpoint)
    url = `https://${config.bucket}.${endpointUrl.host}/${key}`
  }
  
  const record: Omit<UploadRecord, 'id'> = {
    fileName,
    url,
    uploadTime: new Date().toISOString(),
    fileSize: fileBuffer.length,
    key,
  }
  
  const recordId = insertRecord(record)
  
  return {
    id: recordId,
    ...record,
  }
}

export const deleteImage = async (key: string): Promise<void> => {
  if (!s3Client) initS3Client()
  
  const config = getConfig()
  
  const command = new DeleteObjectCommand({
    Bucket: config.bucket,
    Key: key,
  })
  
  await s3Client!.send(command)
}
