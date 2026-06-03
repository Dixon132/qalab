import { contextBridge, ipcRenderer } from 'electron'

/**
 * Minimal contextBridge — exposes only what the renderer genuinely needs.
 * All sensitive Node/Electron APIs remain isolated in the main process.
 */
contextBridge.exposeInMainWorld('electronAPI', {
    /** Application version from package.json */
    getVersion: (): string => process.env.npm_package_version ?? '1.0.0',

    /** Platform string (win32 | darwin | linux) */
    getPlatform: (): string => process.platform,

    /** Send a message to the main process */
    send: (channel: string, data?: unknown): void => {
        const allowedChannels = ['app:quit', 'app:minimize', 'app:maximize']
        if (allowedChannels.includes(channel)) {
            ipcRenderer.send(channel, data)
        }
    },

    /** Listen for messages from the main process */
    on: (channel: string, callback: (...args: unknown[]) => void): void => {
        const allowedChannels = ['app:update-available', 'app:message']
        if (allowedChannels.includes(channel)) {
            ipcRenderer.on(channel, (_event, ...args) => callback(...args))
        }
    },
})

// TypeScript declaration for the exposed API
declare global {
    interface Window {
        electronAPI: {
            getVersion: () => string
            getPlatform: () => string
            send: (channel: string, data?: unknown) => void
            on: (channel: string, callback: (...args: unknown[]) => void) => void
        }
    }
}
