import * as path from 'path'

/**
 * Configuración de rutas de almacenamiento local.
 *
 * Req 1.4: El Sistema SHALL almacenar todos los archivos simulados
 * (documentos, correspondencia) en el sistema de archivos local bajo
 * el directorio `storage/`, sin dependencias de almacenamiento externas.
 *
 * Estructura esperada relativa a la raíz qa-lab/:
 *   storage/
 *   ├── correspondencia/   ← archivos de correspondencia  {uuid}-{filename}
 *   └── documentos/        ← documentos de colegiados     {uuid}-{filename}
 */

/**
 * Directorio base de storage.
 * Se resuelve dos niveles arriba del directorio src/config/ para llegar a qa-lab/storage/.
 */
export const STORAGE_BASE: string = path.resolve(__dirname, '..', '..', '..', 'storage')

/**
 * Rutas absolutas por categoría de archivo.
 */
export const STORAGE_PATHS: Record<'correspondencia' | 'documentos', string> = {
    correspondencia: path.join(STORAGE_BASE, 'correspondencia'),
    documentos: path.join(STORAGE_BASE, 'documentos')
}

/**
 * Devuelve la ruta absoluta del directorio de almacenamiento para una categoría.
 *
 * @param categoria - 'correspondencia' | 'documentos'
 */
export function getStoragePath(categoria: 'correspondencia' | 'documentos'): string {
    return STORAGE_PATHS[categoria]
}

/**
 * Construye la ruta relativa de un archivo almacenado.
 * Formato: `storage/{categoria}/{uuid}-{filename}`
 *
 * @param categoria - Subcarpeta de destino
 * @param filename  - Nombre del archivo (ya con uuid prefijado)
 */
export function buildRelativePath(
    categoria: 'correspondencia' | 'documentos',
    filename: string
): string {
    return `storage/${categoria}/${filename}`
}
