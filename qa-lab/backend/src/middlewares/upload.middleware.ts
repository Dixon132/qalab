import multer, { FileFilterCallback } from 'multer'
import { Request } from 'express'

const ALLOWED_MIME_TYPES = [
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/gif',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
]

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB

const storage = multer.memoryStorage()

const fileFilter = (
    _req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback
): void => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
        cb(null, true)
    } else {
        cb(new Error(`Tipo de archivo no permitido: ${file.mimetype}`))
    }
}

export const uploadMiddleware = multer({
    storage,
    fileFilter,
    limits: { fileSize: MAX_FILE_SIZE },
})

// Convenience shortcuts
export const uploadSingleFile = (fieldName: string) => uploadMiddleware.single(fieldName)
export const uploadMultipleFiles = (fieldName: string, maxCount = 10) =>
    uploadMiddleware.array(fieldName, maxCount)
