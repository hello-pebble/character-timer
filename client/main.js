const { app, BrowserWindow, screen, ipcMain } = require('electron')
const path = require('path')

let win = null

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize
  const winW = 200, winH = 320, margin = 24

  win = new BrowserWindow({
    width: winW,
    height: winH,
    x: margin,
    y: height - winH - margin,   // 왼쪽 하단
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: false,
    resizable: false,
    hasShadow: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      preload: path.join(__dirname, 'preload.js')
    }
  })

  win.loadFile('index.html')

  // 개발 시 DevTools 열기 (배포 시 제거)
  // win.webContents.openDevTools({ mode: 'detach' })

  // 창 밖 클릭해도 항상 위 유지
  win.setAlwaysOnTop(true, 'floating')
  win.setVisibleOnAllWorkspaces(true)  // macOS 전체 화면 앱 위에도 표시

  win.on('closed', () => { win = null })
}

// ── IPC 이벤트 ──

// 렌더러에서 앱 종료 요청
ipcMain.on('close-app', () => {
  app.quit()
})

// 렌더러에서 창 크기 조절 요청 (캐릭터 선택 화면 ↔ 위젯 전환)
ipcMain.on('resize-window', (_, { width, height, center }) => {
  if (!win) return
  win.setSize(width, height)
  if (center) {
    win.center()
  } else {
    // 위젯 모드 — 왼쪽 하단으로 이동
    const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize
    const margin = 24
    win.setPosition(margin, sh - height - margin)
  }
})

// ── 앱 생명주기 ──
app.whenReady().then(() => {
  createWindow()

  // macOS: 독 아이콘 클릭 시 재생성
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Windows / Linux: 모든 창 닫히면 종료
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// 예외 처리 — 렌더러 크래시 방지
app.on('render-process-gone', (_, webContents, details) => {
  console.error('렌더러 프로세스 종료:', details.reason)
  if (details.reason !== 'clean-exit') {
    win?.reload()
  }
})

app.on('child-process-gone', (_, details) => {
  console.error('자식 프로세스 종료:', details.reason)
})
