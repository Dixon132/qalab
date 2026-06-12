import { chromium, Browser } from 'playwright'
import fs from 'fs'
import path from 'path'
import prisma from '../../database/prisma.client'

const SCREENSHOTS_DIR = path.resolve(process.cwd(), '..', 'storage', 'ux-screenshots')

interface UxPathItem {
  path: string
  label: string
}

interface UxResultItem {
  path: string
  label: string
  status: 'PASSED' | 'FAILED'
  screenshot: string | null
  error: string | null
  durationMs: number
  statusCode: number | null
  title: string | null
}

function ensureScreenshotsDir(): void {
  if (!fs.existsSync(SCREENSHOTS_DIR)) {
    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true })
  }
}

let browser: Browser | null = null

async function getBrowser(): Promise<Browser> {
  if (!browser || !browser.isConnected()) {
    browser = await chromium.launch({ headless: true })
  }
  return browser
}

export class UxTestingService {
  async getEscenarios() {
    const scenarios = await prisma.ux_test_scenarios.findMany({
      orderBy: { createdAt: 'desc' },
      include: { executions: { orderBy: { startedAt: 'desc' }, take: 5 } },
    })
    return scenarios.map((s) => ({
      ...s,
      paths: JSON.parse(s.paths) as UxPathItem[],
      executions: s.executions.map((e) => ({
        ...e,
        results: JSON.parse(e.results) as UxResultItem[],
      })),
    }))
  }

  async getEscenario(id: number) {
    const s = await prisma.ux_test_scenarios.findUnique({
      where: { id },
      include: { executions: { orderBy: { startedAt: 'desc' } } },
    })
    if (!s) return null
    return {
      ...s,
      paths: JSON.parse(s.paths) as UxPathItem[],
      executions: s.executions.map((e) => ({
        ...e,
        results: JSON.parse(e.results) as UxResultItem[],
      })),
    }
  }

  async createEscenario(data: { name: string; base_url: string; paths: UxPathItem[] }) {
    const scenario = await prisma.ux_test_scenarios.create({
      data: {
        name: data.name,
        base_url: data.base_url,
        paths: JSON.stringify(data.paths),
      },
    })
    return {
      ...scenario,
      paths: JSON.parse(scenario.paths) as UxPathItem[],
    }
  }

  async updateEscenario(id: number, data: { name?: string; base_url?: string; paths?: UxPathItem[] }) {
    const updateData: Record<string, unknown> = {}
    if (data.name !== undefined) updateData.name = data.name
    if (data.base_url !== undefined) updateData.base_url = data.base_url
    if (data.paths !== undefined) updateData.paths = JSON.stringify(data.paths)
    const scenario = await prisma.ux_test_scenarios.update({ where: { id }, data: updateData })
    return {
      ...scenario,
      paths: JSON.parse(scenario.paths) as UxPathItem[],
    }
  }

  async deleteEscenario(id: number) {
    await prisma.ux_test_scenarios.delete({ where: { id } })
  }

  async ejecutarEscenario(scenarioId: number): Promise<number> {
    const scenario = await prisma.ux_test_scenarios.findUnique({ where: { id: scenarioId } })
    if (!scenario) throw new Error('Escenario no encontrado')

    const paths: UxPathItem[] = JSON.parse(scenario.paths)

    const execution = await prisma.ux_test_executions.create({
      data: {
        scenarioId,
        status: 'RUNNING',
        results: JSON.stringify([]),
        startedAt: new Date(),
      },
    })

    setImmediate(async () => {
      try {
        const results = await this.runUxTests(scenario.base_url, paths, execution.id)
        const allPassed = results.every((r: UxResultItem) => r.status === 'PASSED')
        await prisma.ux_test_executions.update({
          where: { id: execution.id },
          data: {
            status: allPassed ? 'PASSED' : 'FAILED',
            results: JSON.stringify(results),
            completedAt: new Date(),
          },
        })
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Error desconocido'
        const results: UxResultItem[] = paths.map((p) => ({
          path: p.path,
          label: p.label,
          status: 'FAILED' as const,
          screenshot: null,
          error: message,
          durationMs: 0,
          statusCode: null,
          title: null,
        }))
        await prisma.ux_test_executions.update({
          where: { id: execution.id },
          data: {
            status: 'FAILED',
            results: JSON.stringify(results),
            completedAt: new Date(),
          },
        })
      }
    })

    return execution.id
  }

  private async runUxTests(
    baseUrl: string,
    paths: UxPathItem[],
    executionId: number
  ): Promise<UxResultItem[]> {
    ensureScreenshotsDir()
    const b = await getBrowser()
    const context = await b.newContext({
      viewport: { width: 1280, height: 720 },
      ignoreHTTPSErrors: true,
    })

    const results: UxResultItem[] = []

    for (const item of paths) {
      const page = await context.newPage()
      const start = Date.now()
      const url = `${baseUrl.replace(/\/+$/, '')}/${item.path.replace(/^\/+/, '')}`

      try {
        const response = await page.goto(url, {
          waitUntil: 'networkidle',
          timeout: 15000,
        })

        const statusCode = response?.status() ?? null
        const title = await page.title()
        // eslint-disable-next-line
        const bodyText: string = await page.evaluate(`document.body ? (document.body.innerText || '').trim() : ''`)

        let status: 'PASSED' | 'FAILED' = 'PASSED'
        let error: string | null = null

        if (statusCode !== null && statusCode >= 400) {
          status = 'FAILED'
          error = `HTTP ${statusCode}`
        } else if (!bodyText || bodyText.length < 5) {
          status = 'FAILED'
          error = 'Pagina sin contenido visible'
        }

        const screenshotFile = `ux-${executionId}-${item.path.replace(/[^a-zA-Z0-9]/g, '_')}.png`
        const screenshotPath = path.join(SCREENSHOTS_DIR, screenshotFile)
        await page.screenshot({ path: screenshotPath, fullPage: true })

        results.push({
          path: item.path,
          label: item.label,
          status,
          screenshot: screenshotFile,
          error,
          durationMs: Date.now() - start,
          statusCode,
          title,
        })
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Error desconocido'
        results.push({
          path: item.path,
          label: item.label,
          status: 'FAILED',
          screenshot: null,
          error: message,
          durationMs: Date.now() - start,
          statusCode: null,
          title: null,
        })
      } finally {
        await page.close().catch(() => {})
      }
    }

    await context.close()
    return results
  }

  async getEjecuciones(scenarioId?: number) {
    const where = scenarioId ? { scenarioId } : {}
    const executions = await prisma.ux_test_executions.findMany({
      where,
      orderBy: { startedAt: 'desc' },
      include: { scenario: true },
    })
    return executions.map((e) => ({
      ...e,
      results: JSON.parse(e.results) as UxResultItem[],
    }))
  }

  async getEjecucion(id: number) {
    const e = await prisma.ux_test_executions.findUnique({
      where: { id },
      include: { scenario: true },
    })
    if (!e) return null
    return {
      ...e,
      results: JSON.parse(e.results) as UxResultItem[],
    }
  }

  getScreenshotPath(filename: string): string | null {
    const filePath = path.join(SCREENSHOTS_DIR, filename)
    if (fs.existsSync(filePath)) return filePath
    return null
  }

  async closeBrowser(): Promise<void> {
    if (browser) {
      await browser.close().catch(() => {})
      browser = null
    }
  }
}

export default new UxTestingService()
