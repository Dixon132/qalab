/**
 * Local file storage helper — simulates S3-style object storage using the
 * local `storage/` directory.
 * Requirements: 1.4, 11.1, 12.1
 *
 * Files are stored as: storage/{categoria}/{uuid}-{originalname}
 */
import { v4 as uuidv4 } from 'uuid'
import * as fs from 'fs/promises'
import * as path from 'path'
import { generarUrlTemporal, verificarUrlTemporal } from './url-temporal'

/**
 * Base storage directory resolved relative to the project root.
 * The backend lives at `qa-lab/backend/src/helpers/`, so we go up 4 levels
 * to reach `qa-lab/`, then descend into `storage/`.
 */
const STORAGE_BASE = path.resolve(__dirname, '..', '..', '..', 'storage')

/**
 * Saves a file buffer to the local storage directory.
 *
 * @param categoria - Storage category: 'correspondencia' or 'documentos'
 * @param originalname - Original filename provided by the uploader
 * @param buffer - File contents as a Buffer
 * @returns Relative storage path in the format `storage/{categoria}/{uuid}-{filename}`
 */
export async function guardarArchivo(
    categoria: 'correspondencia' | 'documentos',
    originalname: string,
    buffer: Buffer
): Promise<string> {
    const filename = `${uuidv4()}-${originalname}`
    const destDir = path.join(STORAGE_BASE, categoria)
    await fs.mkdir(destDir, { recursive: true })
    await fs.writeFile(path.join(destDir, filename), buffer)
    return `storage/${categoria}/${filename}`
}

/**
 * Reads a file from local storage.
 *
 * @param rutaRelativa - Relative path as returned by `guardarArchivo`
 * @returns File contents as a Buffer
 */
export async function leerArchivo(rutaRelativa: string): Promise<Buffer> {
    // rutaRelativa starts with "storage/..." — resolve against the project root
    const fullPath = path.resolve(STORAGE_BASE, '..', rutaRelativa)
    return fs.readFile(fullPath)
}

// Re-export URL helpers so consumers can import everything from this module
export { generarUrlTemporal, verificarUrlTemporal }
