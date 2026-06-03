import * as bcrypt from 'bcryptjs'
import * as jwt from 'jsonwebtoken'
import { Prisma } from '@prisma/client'
import prisma from '../../database/prisma.client'
import { JWT_SECRET, JWT_EXPIRATION, BCRYPT_SALT_ROUNDS } from '../../config/jwt.config'
import { BadRequestError, UnauthorizedError } from '../../middlewares/error.middleware'

/** Cast JWT_EXPIRATION to the type expected by jwt.sign's expiresIn option */
const EXPIRES_IN = JWT_EXPIRATION as jwt.SignOptions['expiresIn']

export interface SignupDto {
    nombre: string
    apellido: string
    correo: string
    contrasena: string
    telefono?: string
    direccion?: string
}

export interface LoginDto {
    correo: string
    contrasena: string
}

export interface LoginCampoDto {
    carnet_identidad: string
    pin_acceso: string
}

export class AuthService {
    async signup(dto: SignupDto) {
        // Req 5.1: Check unique email (business-level uniqueness)
        const existing = await prisma.usuarios.findFirst({ where: { correo: dto.correo } })
        if (existing) throw new BadRequestError('Ya existe')

        // Req 5.3: Hash password with minimum cost factor 10
        const hash = await bcrypt.hash(dto.contrasena, BCRYPT_SALT_ROUNDS)

        // Req 5.4: Create user with estado=ACTIVO and default role NO_DEFINIDO
        const user = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
            const newUser = await tx.usuarios.create({
                data: {
                    nombre: dto.nombre,
                    apellido: dto.apellido,
                    correo: dto.correo,
                    contrase_a: hash,
                    telefono: dto.telefono,
                    direccion: dto.direccion,
                    estado: 'ACTIVO',
                },
            })
            await tx.roles.create({
                data: {
                    id_usuario: newUser.id_usuario,
                    rol: 'NO_DEFINIDO',
                    activo: true,
                    fecha_inicio: new Date(),
                    fecha_fin: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
                },
            })
            return newUser
        })

        const rol = await prisma.roles.findFirst({
            where: { id_usuario: user.id_usuario, activo: true },
            orderBy: { id_rol: 'desc' },
        })

        // Req 5.8-5.9: JWT with role payload, expires 8h
        const token = jwt.sign(
            {
                userId: user.id_usuario,
                rol: rol
                    ? { rol: rol.rol, fecha_inicio: rol.fecha_inicio, fecha_fin: rol.fecha_fin, activo: rol.activo }
                    : null,
            },
            JWT_SECRET,
            { expiresIn: EXPIRES_IN }
        )

        const { contrase_a: _pw, ...safeUser } = user as Record<string, unknown>
        return { user: safeUser, token }
    }

    async login(dto: LoginDto) {
        // Req 5.5-5.6: Find by email first
        const user = await prisma.usuarios.findFirst({ where: { correo: dto.correo } })
        if (!user) throw new UnauthorizedError('Credenciales inválidas')

        // Req 5.7: Compare password
        const valid = await bcrypt.compare(dto.contrasena, (user as Record<string, unknown>).contrase_a as string ?? '')
        if (!valid) throw new UnauthorizedError('Credenciales inválidas')

        // Req 5.8: Find active role
        const rol = await prisma.roles.findFirst({
            where: { id_usuario: user.id_usuario, activo: true },
            orderBy: { id_rol: 'desc' },
        })

        // Req 5.9: JWT expires 8h
        const token = jwt.sign(
            {
                userId: user.id_usuario,
                rol: rol
                    ? { rol: rol.rol, fecha_inicio: rol.fecha_inicio, fecha_fin: rol.fecha_fin, activo: rol.activo }
                    : null,
            },
            JWT_SECRET,
            { expiresIn: EXPIRES_IN }
        )

        const { contrase_a: _pw, ...safeUser } = user as Record<string, unknown>
        return { user: safeUser, token }
    }

    async loginCampo(dto: LoginCampoDto) {
        // Req 5.12: Authenticate Colegiado or Pasante
        const colegiado = await prisma.colegiados.findFirst({
            where: { carnet_identidad: dto.carnet_identidad },
        })
        if (colegiado) {
            const pinHash = (colegiado as Record<string, unknown>).pin_acceso as string | null
            if (!pinHash) throw new UnauthorizedError('Pin de acceso no configurado')
            const valid = await bcrypt.compare(dto.pin_acceso, pinHash)
            if (!valid) throw new UnauthorizedError('Credenciales inválidas')
            const token = jwt.sign(
                { colegiadoId: colegiado.id_colegiado, tipo: 'COLEGIADO' },
                JWT_SECRET,
                { expiresIn: EXPIRES_IN }
            )
            return { user: colegiado, tipo: 'COLEGIADO', token }
        }

        const pasante = await prisma.pasantes.findFirst({
            where: { carnet_identidad: dto.carnet_identidad },
        })
        if (pasante) {
            const pinHash = (pasante as Record<string, unknown>).pin_acceso as string | null
            if (!pinHash) throw new UnauthorizedError('Pin de acceso no configurado')
            const valid = await bcrypt.compare(dto.pin_acceso, pinHash)
            if (!valid) throw new UnauthorizedError('Credenciales inválidas')
            const token = jwt.sign(
                { pasanteId: pasante.id_pasante, tipo: 'PASANTE' },
                JWT_SECRET,
                { expiresIn: EXPIRES_IN }
            )
            return { user: pasante, tipo: 'PASANTE', token }
        }

        throw new UnauthorizedError('Credenciales inválidas')
    }

    async me(userId: number) {
        const user = await prisma.usuarios.findUnique({ where: { id_usuario: userId } })
        if (!user) throw new UnauthorizedError('Usuario no encontrado')

        const rol = await prisma.roles.findFirst({
            where: { id_usuario: userId, activo: true },
            orderBy: { id_rol: 'desc' },
        })

        const { contrase_a: _pw, ...safeUser } = user as Record<string, unknown>
        return { user: safeUser, rol }
    }
}

export default new AuthService()

