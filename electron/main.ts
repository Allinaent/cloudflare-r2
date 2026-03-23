import { app, BrowserWindow, ipcMain, dialog, clipboard } from 'electron'
import path from 'path'
import Store from 'electron-store'
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'
import { Upload } from '@aws-sdk/lib-storage'
import fs from 'fs'

// 使用 SQLite3 替代 sql.js
import Database from 'better-sqlite3'

let store: Store | null = null
let db: Database.Database | null = null

let mainWindow: BrowserWindow | null = null

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged

function initStore() {
  store = new Store({
    name: 'r2-config',
    encryptionKey: 'r2-image-host-secure-key-2024',
  })
}

function initDatabase() {
  const dbPath = path.join(app.getPath('userData'), 'uploads.db')
  db = new Database(dbPath)
  
  db.exec(`
    CREATE TABLE IF NOT EXISTS uploads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      url TEXT NOT NULL,
      uploadedAt TEXT NOT NULL,
      fileSize INTEGER NOT NULL,
      key TEXT NOT NULL
    )
  `)
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  // 加载页面
  if (isDev) {
    console.log('Loading dev server: http://localhost:3000/')
    mainWindow.loadURL('http://localhost:3000/')
  } else {
    const indexPath = path.join(__dirname, '../dist/index.html')
    console.log('Loading file:', indexPath)
    console.log('File exists:', fs.existsSync(indexPath))
    mainWindow.loadFile(indexPath)
  }
  
  // 打开开发者工具以便调试
  mainWindow.webContents.openDevTools()

  mainWindow.on('closed', () => {
    mainWindow = null
  })
  
  // 监听加载失败
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error('Failed to load:', errorCode, errorDescription)
  })
}

function getS3Client(): S3Client | null {
  if (!store) return null
  
  const config = store.get('r2Config') as {
    accessKeyId: string
    secretAccessKey: string
    endpoint: string
    bucket: string
  } | undefined

  if (!config || !config.accessKeyId || !config.secretAccessKey || !config.endpoint || !config.bucket) {
    return null
  }

  return new S3Client({
    region: 'auto',
    endpoint: config.endpoint,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  })
}

function getPublicUrl(key: string): string {
  if (!store) return ''
  
  const config = store.get('r2Config') as { bucket: string; endpoint: string } | undefined
  if (!config) return ''
  return `${config.endpoint}/${config.bucket}/${key}`
}

ipcMain.handle('get-config', () => {
  if (!store) return null
  
  const config = store.get('r2Config') as {
    accessKeyId: string
    secretAccessKey: string
    endpoint: string
    bucket: string
  } | undefined

  if (!config) {
    return null
  }

  return {
    accessKeyId: config.accessKeyId,
    endpoint: config.endpoint,
    bucket: config.bucket,
  }
})

ipcMain.handle('save-config', (_event, config: {
  accessKeyId: string
  secretAccessKey: string
  endpoint: string
  bucket: string
}) => {
  if (!store) return false
  
  store.set('r2Config', config)
  return true
})

ipcMain.handle('check-config', () => {
  if (!store) return false
  
  const config = store.get('r2Config')
  return !!config
})

ipcMain.handle('upload-file', async (_event, file: { name: string; data: ArrayBuffer; customName?: string }) => {
  const s3Client = getS3Client()
  if (!store) throw new Error('Store not initialized')
  
  const config = store.get('r2Config') as { bucket: string } | undefined

  if (!s3Client || !config) {
    throw new Error('请先配置 R2')
  }

  const timestamp = Date.now()
  const ext = path.extname(file.name)
  const baseName = path.basename(file.name, ext)
  const key = file.customName
    ? `${file.customName}${ext}`
    : `${baseName}_${timestamp}${ext}`

  try {
    const upload = new Upload({
      client: s3Client,
      params: {
        Bucket: config.bucket,
        Key: key,
        Body: Buffer.from(file.data),
        ContentType: `image/${ext.slice(1)}`,
      },
    })

    await upload.done()

    const url = getPublicUrl(key)
    const now = new Date().toISOString()

    if (db) {
      const stmt = db.prepare('INSERT INTO uploads (filename, url, uploadedAt, fileSize, key) VALUES (?, ?, ?, ?, ?)')
      stmt.run(file.customName || `${baseName}_${timestamp}${ext}`, url, now, file.data.byteLength, key)
    }

    return { url, key }
  } catch (error) {
    console.error('Upload error:', error)
    throw error
  }
})

ipcMain.handle('search-images', (_event, keyword: string) => {
  if (!db) return []
  
  if (keyword) {
    const stmt = db.prepare('SELECT * FROM uploads WHERE filename LIKE ? ORDER BY uploadedAt DESC')
    return stmt.all(`%${keyword}%`)
  } else {
    const stmt = db.prepare('SELECT * FROM uploads ORDER BY uploadedAt DESC LIMIT 100')
    return stmt.all()
  }
})

ipcMain.handle('delete-image', async (_event, id: number, key: string) => {
  const s3Client = getS3Client()
  if (!store) throw new Error('Store not initialized')
  
  const config = store.get('r2Config') as { bucket: string } | undefined

  if (!s3Client || !config) {
    throw new Error('请先配置 R2')
  }

  try {
    await s3Client.send(new DeleteObjectCommand({
      Bucket: config.bucket,
      Key: key,
    }))

    if (db) {
      const stmt = db.prepare('DELETE FROM uploads WHERE id = ?')
      stmt.run(id)
    }

    return true
  } catch (error) {
    console.error('Delete error:', error)
    throw error
  }
})

ipcMain.handle('copy-to-clipboard', (_event, text: string) => {
  clipboard.writeText(text)
  return true
})

ipcMain.handle('get-stats', () => {
  if (!db) return { totalImages: 0, totalSize: 0 }
  
  const countResult = db.prepare('SELECT COUNT(*) as count FROM uploads').get() as { count: number }
  const sizeResult = db.prepare('SELECT SUM(fileSize) as total FROM uploads').get() as { total: number | null }

  return {
    totalImages: countResult?.count || 0,
    totalSize: sizeResult?.total || 0,
  }
})

ipcMain.handle('select-file', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp'] }
    ]
  })

  if (result.canceled) {
    return []
  }

  return result.filePaths
})

app.whenReady().then(() => {
  console.log('App is ready')
  console.log('Is Dev:', isDev)
  console.log('UserData path:', app.getPath('userData'))
  
  initStore()
  initDatabase()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
