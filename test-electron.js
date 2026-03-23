const { app, BrowserWindow } = require('electron')

let mainWindow = null

function createWindow() {
  console.log('Creating window...')
  mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  })

  mainWindow.loadURL('https://www.baidu.com')
  console.log('Window created!')
}

app.whenReady().then(() => {
  console.log('App ready!')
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
