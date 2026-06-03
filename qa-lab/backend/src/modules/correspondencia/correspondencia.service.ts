import correspondenciaRepository from './correspondencia.repository'
import { guardarArchivo, generarUrlTemporal } from '../../helpers/file-storage'
import prisma from '../../database/prisma.client'
import { NotFoundError } from '../../middlewares/error.middleware'

export class CorrespondenciaService {
    async getAll() {
        return correspondenciaRepository.findAll()
    }

    async getByDestinatario(idDestinatario: number) {
        return correspondenciaRepository.findByDestinatario(idDestinatario)
    }

    /**
     * Req 11.1: Upload + store local path as contenido
     */
    async create(data: {
        asunto: string
        resumen?: string
        remitente?: string
        id_destinatario?: number
        file?: Express.Multer.File
    }) {
        let rutaLocal = ''
        if (data.file) {
            rutaLocal = await guardarArchivo('correspondencia', data.file.originalname, data.file.buffer)
        }

        return correspondenciaRepository.create({
            asunto: data.asunto,
            contenido: rutaLocal,
            resumen: data.resumen,
            remitente: data.remitente,
            id_destinatario: data.id_destinatario,
        })
    }

    /**
     * Req 11.2: Generate temporary URL (5 min default, or qa_settings.default_timeout)
     */
    async getUrlTemporal(id: number) {
        const correspondencia = await correspondenciaRepository.findById(id)
        if (!correspondencia) throw new NotFoundError('Correspondencia no encontrada')

        // Check qa_settings for custom timeout
        const setting = await prisma.qa_settings.findUnique({ where: { clave: 'default_timeout' } })
        const expiresInSeconds = setting ? Math.floor(parseInt(setting.valor) / 1000) : 300

        const url = generarUrlTemporal(correspondencia.contenido ?? '', expiresInSeconds)
        return { url, correspondencia }
    }

    async marcarVisto(id: number) {
        return correspondenciaRepository.marcarVisto(id)
    }

    async cambiarEstado(id: number, estado: string) {
        return correspondenciaRepository.cambiarEstado(id, estado)
    }
}

export default new CorrespondenciaService()
