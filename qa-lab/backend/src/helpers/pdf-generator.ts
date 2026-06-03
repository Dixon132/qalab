/**
 * Local PDF generation helper — no Puppeteer / headless browser.
 * Requirements: 14.1
 *
 * Tries to use `pdfkit` if installed; falls back to a minimal valid PDF buffer
 * when pdfkit is not available so the backend can still function without it.
 */

export interface PdfOptions {
    titulo: string
    contenido: string[]
    fecha?: string
}

/**
 * Generates a PDF buffer from the provided options.
 * Uses pdfkit when available; otherwise produces a minimal valid PDF.
 *
 * @param options - Title, content lines, and optional date for the document
 * @returns Buffer containing the generated PDF
 */
export async function generarPDF(options: PdfOptions): Promise<Buffer> {
    try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const PDFDocument = require('pdfkit')
        return new Promise<Buffer>((resolve, reject) => {
            const doc = new PDFDocument({ margin: 40 })
            const chunks: Buffer[] = []

            doc.on('data', (chunk: Buffer) => chunks.push(chunk))
            doc.on('end', () => resolve(Buffer.concat(chunks)))
            doc.on('error', reject)

            // Title
            doc.fontSize(18).text(options.titulo, { align: 'center' })
            doc.moveDown()

            // Optional date
            if (options.fecha) {
                doc.fontSize(10).text(`Fecha: ${options.fecha}`)
                doc.moveDown()
            }

            // Body lines
            options.contenido.forEach((line) => {
                doc.fontSize(12).text(line)
            })

            doc.end()
        })
    } catch {
        // Fallback: minimal valid PDF-1.4 structure when pdfkit is not installed
        const lines = [
            `%PDF-1.4`,
            `1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj`,
            `2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj`,
            `3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Resources<<>>>>endobj`,
            `xref`,
            `0 4`,
            `0000000000 65535 f `,
            `0000000009 00000 n `,
            `0000000058 00000 n `,
            `0000000115 00000 n `,
            `trailer<</Size 4/Root 1 0 R>>`,
            `startxref`,
            `190`,
            `%%EOF`,
        ]
        return Buffer.from(lines.join('\n'), 'utf-8')
    }
}
