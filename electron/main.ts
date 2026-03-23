import { app, BrowserWindow, ipcMain, clipboard, dialog } from 'electron'
import path from 'path'
import { saveConfig, getConfig } from './services/configService'
import { testConnection, uploadImage, deleteImage } from './services/r2Service'
import { getRecords, deleteRecord as deleteDbRecord } from './services/databaseService'

let mainWindow: BrowserWindow | null = null

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error)
  dialog.showErrorBox('应用错误', `未捕获的异常: ${error.message}`)
})

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason)
})

function createWindow() {
  console.log('Creating main window...')
  
  try {
    mainWindow = new BrowserWindow({
      width: 1200,
      height: 800,
      title: 'R2 图床客户端',
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: false,
        webSecurity: true,
      },
      show: false,
    })

    mainWindow.once('ready-to-show', () => {
      console.log('Window ready to show')
      mainWindow?.show()
    })

    const devServerUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173'
    console.log('Loading URL:', devServerUrl)
    
    mainWindow.loadURL(devServerUrl).catch((err) => {
      console.error('Failed to load URL:', err)
      dialog.showErrorBox('加载失败', `无法加载页面: ${err.message}\n请确保 Vite 开发服务器已启动`)
    })

    mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
      console.error('did-fail-load:', errorCode, errorDescription)
    })

    mainWindow.on('closed', () => {
      mainWindow = null
    })

    // 打开开发者工具便于调试
    // mainWindow.webContents.openDevTools()
    
  } catch (error: any) {
    console.error('Failed to create window:', error)
    dialog.showErrorBox('窗口创建失败', error.message)
  }
}

function registerIpcHandlers() {
  console.log('Registering IPC handlers...')
  
  ipcMain.handle('save-config', async (_, config) => {
    try {
      saveConfig(config)
      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('get-config', async () => {
    try {
      return { success: true, data: getConfig() }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('test-connection', async (_, config) => {
    try {
      const result = await testConnection(config)
      return { success: true, data: result }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('upload-image', async (_, arrayBuffer, fileName, contentType) => {
    try {
      const buffer = Buffer.from(arrayBuffer)
      const result = await uploadImage(buffer, fileName, contentType)
      return { success: true, data: result }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('get-upload-records', async (_, keyword) => {
    try {
      const result = getRecords(keyword)
      return { success: true, data: result }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('delete-record', async (_, id, key) => {
    try {
      await deleteImage(key)
      deleteDbRecord(id)
      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('copy-to-clipboard', async (_, text) => {
    try {
      clipboard.writeText(text)
      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })
  
  console.log('IPC handlers registered successfully')
}

app.whenReady().then(() => {
  console.log('App is ready!')
  try {
    registerIpcHandlers()
    createWindow()
  } catch (error) {
    console.error('Error during initialization:', error)
  }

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

app.on('ready', () => {
  console.log('App ready event fired')
})
