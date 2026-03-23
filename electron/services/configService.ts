import { app } from 'electron'
import fs from 'fs'
import path from 'path'
import { R2Config } from '../types'

const CONFIG_FILE = 'r2-config.json'
let configPath: string | null = null

const getConfigPath = (): string => {
  if (!configPath) {
    configPath = path.join(app.getPath('userData'), CONFIG_FILE)
  }
  return configPath
}

const simpleEncrypt = (text: string, key: string): string => {
  let result = ''
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length))
  }
  return Buffer.from(result).toString('base64')
}

const simpleDecrypt = (encrypted: string, key: string): string => {
  const buf = Buffer.from(encrypted, 'base64').toString()
  let result = ''
  for (let i = 0; i < buf.length; i++) {
    result += String.fromCharCode(buf.charCodeAt(i) ^ key.charCodeAt(i % key.length))
  }
  return result
}

const ENCRYPTION_KEY = 'r2-client-encryption-key-2024'

export const saveConfig = (config: R2Config): void => {
  const configData = JSON.stringify(config)
  const encrypted = simpleEncrypt(configData, ENCRYPTION_KEY)
  fs.writeFileSync(getConfigPath(), encrypted, 'utf8')
}

export const getConfig = (): R2Config => {
  const defaultConfig: R2Config = {
    accessKeyId: '',
    secretAccessKey: '',
    endpoint: '',
    bucket: '',
    customDomain: '',
  }
  
  try {
    if (fs.existsSync(getConfigPath())) {
      const encrypted = fs.readFileSync(getConfigPath(), 'utf8')
      const decrypted = simpleDecrypt(encrypted, ENCRYPTION_KEY)
      return JSON.parse(decrypted)
    }
  } catch (error) {
    console.error('Error reading config:', error)
  }
  
  return defaultConfig
}

export const hasConfig = (): boolean => {
  const config = getConfig()
  return !!(config.accessKeyId && config.secretAccessKey && config.endpoint && config.bucket)
}
