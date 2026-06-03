import prisma from '../../database/prisma.client'
import { guardarArchivo, generarUrlTemporal } from '../../helpers/file-storage'
import { NotFoundError } from '../../middlewares/error.middleware'

export class DocumentosService {
    /**
     * Req 12.1: Upload document — store local path
     * NOTE: No auth check here — CU-14 intentional bug
     */
    async upload(colegiadoId: number, data: {
        tipo_documento?: string
        fecha_entrega?: string
        fecha_vencimiento?: string
        estado?: string
        file: Express.Multer.File
    }) {
        const rutaLocal = await guardarArchivo('documentos', data.file.originalname, data.file.buffer)

        return prisma.documentos_colegiados.create({
            data: {
                id_colegiado: colegiadoId,
                tipo_documento: data.tipo_documento,
                archivo: rutaLocal,
                fecha_entrega: data.fecha_entrega ? new Date(data.fecha_entrega) : new Date(),
                fecha_vencimiento: data.fecha_vencimiento ? new Date(data.fecha_vencimiento) : undefined,
                estado: data.estado ?? 'ACTIVO',
            },
        })
    }

    /**
     * Req 12.2: Temporary URL (5 min)
     */
    async getUrlTemporal(id: number) {
        const doc = await prisma.documentos_colegiados.findUnique({ where: { id_documento: id } })
        if (!doc) throw new NotFoundError('Documento no encontrado')
        const url = generarUrlTemporal(doc.archivo ?? '', 300)
        return { url, documento: doc }
    }

    /**
     * Req 12.4: Update estado — if same estado, process and return success (no error)
     */
    async updateEstado(id: number, estado: string) {
        const doc = await prisma.documentos_colegiados.findUnique({ where: { id_documento: id } })
        if (!doc) throw new NotFoundError('Documento no encontrado')
        // Req 12.4: Even if same estado, just update and return success
        return prisma.documentos_colegiados.update({ where: { id_documento: id }, data: { estado } })
    }
}

export default new DocumentosService()
