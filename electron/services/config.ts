import Store from 'electron-store'
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto'

export interface R2Config {
  accessKeyId: string
  secretAccessKey: string
  endpoint: string
  bucket: string
  publicUrl?: string
}

const ALGORITHM = 'aes-256-cbc'
const ENCRYPTION_KEY = scryptSync('r2-image-bed-secret', 'salt', 32)

export class ConfigManager {
  private store: Store

  constructor() {
    this.store = new Store({
      name: 'config',
      encryptionKey: 'r2-image-bed-encryption-key'
    })
  }

  private encrypt(text: string): string {
    const iv = randomBytes(16)
    const cipher = createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv)
    let encrypted = cipher.update(text, 'utf8', 'hex')
    encrypted += cipher.final('hex')
    return iv.toString('hex') + ':' + encrypted
  }

  private decrypt(encryptedText: string): string {
    const [ivHex, encrypted] = encryptedText.split(':')
    const iv = Buffer.from(ivHex, 'hex')
    const decipher = createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv)
    let decrypted = decipher.update(encrypted, 'hex', 'utf8')
    decrypted += decipher.final('utf8')
    return decrypted
  }

  saveConfig(config: R2Config): void {
    const encryptedConfig = {
      accessKeyId: this.encrypt(config.accessKeyId),
      secretAccessKey: this.encrypt(config.secretAccessKey),
      endpoint: config.endpoint,
      bucket: config.bucket,
      publicUrl: config.publicUrl || ''
    }
    this.store.set('r2Config', encryptedConfig)
  }

  getConfig(): R2Config | null {
    const config = this.store.get('r2Config') as any
    if (!config) return null
    
    return {
      accessKeyId: this.decrypt(config.accessKeyId),
      secretAccessKey: this.decrypt(config.secretAccessKey),
      endpoint: config.endpoint,
      bucket: config.bucket,
      publicUrl: config.publicUrl
    }
  }

  hasConfig(): boolean {
    return this.store.has('r2Config')
  }
}
