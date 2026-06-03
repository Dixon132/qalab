import { Menu, app, BrowserWindow, shell } from 'electron'

const APP_NAME = 'QA-LAB CDPLP'

export function setApplicationMenu(): void {
    const template: Electron.MenuItemConstructorOptions[] = [
        {
            label: 'Archivo',
            submenu: [
                {
                    label: 'Nueva Ejecución',
                    accelerator: 'CmdOrCtrl+N',
                    click: () => {
                        const win = BrowserWindow.getFocusedWindow()
                        if (win) win.webContents.send('menu:new-execution')
                    },
                },
                { type: 'separator' },
                {
                    label: 'Salir',
                    accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Alt+F4',
                    click: () => {
                        app.quit()
                    },
                },
            ],
        },
        {
            label: 'Ver',
            submenu: [
                {
                    label: 'Recargar',
                    accelerator: 'CmdOrCtrl+R',
                    click: (_item, focusedWindow) => {
                        if (focusedWindow) focusedWindow.reload()
                    },
                },
                {
                    label: 'Forzar Recarga',
                    accelerator: 'CmdOrCtrl+Shift+R',
                    click: (_item, focusedWindow) => {
                        if (focusedWindow) focusedWindow.webContents.reloadIgnoringCache()
                    },
                },
                { type: 'separator' },
                {
                    label: 'Dashboard',
                    accelerator: 'CmdOrCtrl+1',
                    click: () => {
                        const win = BrowserWindow.getFocusedWindow()
                        if (win) win.webContents.send('menu:navigate', '/')
                    },
                },
                {
                    label: 'Historial',
                    accelerator: 'CmdOrCtrl+2',
                    click: () => {
                        const win = BrowserWindow.getFocusedWindow()
                        if (win) win.webContents.send('menu:navigate', '/historial')
                    },
                },
                { type: 'separator' },
                {
                    label: 'Herramientas de Desarrollo',
                    accelerator: 'F12',
                    click: (_item, focusedWindow) => {
                        if (focusedWindow) {
                            if (focusedWindow.webContents.isDevToolsOpened()) {
                                focusedWindow.webContents.closeDevTools()
                            } else {
                                focusedWindow.webContents.openDevTools()
                            }
                        }
                    },
                },
                {
                    label: 'Pantalla Completa',
                    accelerator: 'F11',
                    click: (_item, focusedWindow) => {
                        if (focusedWindow) {
                            focusedWindow.setFullScreen(!focusedWindow.isFullScreen())
                        }
                    },
                },
            ],
        },
        {
            label: 'Ayuda',
            submenu: [
                {
                    label: `Acerca de ${APP_NAME}`,
                    click: () => {
                        const win = BrowserWindow.getFocusedWindow()
                        if (win) {
                            win.webContents.send('menu:about')
                        }
                    },
                },
                { type: 'separator' },
                {
                    label: 'Documentación',
                    click: async () => {
                        await shell.openExternal('https://github.com/cdplp/qa-lab')
                    },
                },
            ],
        },
    ]

    // macOS-specific adjustments
    if (process.platform === 'darwin') {
        template.unshift({
            label: app.name,
            submenu: [
                { role: 'about', label: `Acerca de ${APP_NAME}` },
                { type: 'separator' },
                { role: 'services' },
                { type: 'separator' },
                { role: 'hide', label: `Ocultar ${APP_NAME}` },
                { role: 'hideOthers', label: 'Ocultar Otros' },
                { role: 'unhide', label: 'Mostrar Todo' },
                { type: 'separator' },
                { role: 'quit', label: `Salir de ${APP_NAME}` },
            ],
        })
    }

    const menu = Menu.buildFromTemplate(template)
    Menu.setApplicationMenu(menu)
}
