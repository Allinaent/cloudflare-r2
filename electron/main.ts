import { app, BrowserWindow, ipcMain, dialog, clipboard } from 'electron'
import { join } from 'path'
import { R2Service } from './services/r2'
import { ConfigManager } from './services/config'
import { Database } from './services/database'

let mainWindow: BrowserWindow | null = null
let r2Service: R2Service | null = null
let configManager: ConfigManager
let database: Database

const isDev = !app.isPackaged

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 15, y: 15 }
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(join(__dirname, '../dist/index.html'))
  }
}

app.whenReady().then(async () => {
  configManager = new ConfigManager()
  database = new Database(app.getPath('userData'))
  
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    database.close()
    app.quit()
  }
})

ipcMain.handle('config:get', async () => {
  return configManager.getConfig()
})

ipcMain.handle('config:save', async (_event, config: any) => {
  configManager.saveConfig(config)
  r2Service = new R2Service(config)
  return true
})

ipcMain.handle('config:has', async () => {
  return configManager.hasConfig()
})

ipcMain.handle('upload:selectFiles', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp'] }
    ]
  })
  return result.filePaths
})

ipcMain.handle('upload:upload', async (_event, filePath: string, customName?: string) => {
  if (!r2Service) {
    const config = configManager.getConfig()
    if (!config) throw new Error('请先配置 R2')
    r2Service = new R2Service(config)
  }
  
  const result = await r2Service.uploadFile(filePath, customName)
  
  database.insertRecord({
    name: result.name,
    url: result.url,
    size: result.size,
    uploadTime: Date.now()
  })
  
  return result
})

ipcMain.handle('upload:copyUrl', async (_event, url: string) => {
  clipboard.writeText(url)
  return true
})

ipcMain.handle('records:search', async (_event, keyword: string) => {
  return database.searchRecords(keyword)
})

ipcMain.handle('records:getAll', async () => {
  return database.getAllRecords()
})

ipcMain.handle('records:delete', async (_event, id: number, name: string) => {
  if (!r2Service) {
    const config = configManager.getConfig()
    if (!config) throw new Error('请先配置 R2')
    r2Service = new R2Service(config)
  }
  
  await r2Service.deleteFile(name)
  database.deleteRecord(id)
  return true
})

ipcMain.handle('records:getStats', async () => {
  return database.getStats()
})
