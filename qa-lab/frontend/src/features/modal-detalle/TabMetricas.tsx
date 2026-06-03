import type { QaExecution, QaMetrics } from '../../types/qa.types'

// ── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (v: number | null | undefined, unit: string) =>
  v == null ? '—' : `${v.toFixed(1)} ${unit}`

// ── Mini bar chart (SVG, no deps) ─────────────────────────────────────────────
interface BarChartProps {
  values: { label: string; value: number; color: string }[]
  unit: string
  height?: number
}

function BarChart({ values, unit, height = 80 }: BarChartProps) {
  const max = Math.max(...values.map(v => v.value), 0.001)
  const barW = 40
  const gap = 16
  const totalW = values.length * (barW + gap) - gap + 40
  const labelH = 28

  return (
    <svg width={totalW} height={height + labelH} style={{ overflow: 'visible' }}>
      {values.map((v, i) => {
        const x = i * (barW + gap) + 20
        const barH = Math.round((v.value / max) * height)
        const y = height - barH
        return (
          <g key={v.label}>
            {/* Bar */}
            <rect x={x} y={y} width={barW} height={barH} fill={v.color} opacity={0.85} />
            {/* Value label */}
            <text
              x={x + barW / 2} y={y - 4}
              textAnchor="middle" fontSize={10} fill="#374151"
            >
              {v.value.toFixed(1)}
            </text>
            {/* X label */}
            <text
              x={x + barW / 2} y={height + labelH - 4}
              textAnchor="middle" fontSize={10} fill="#6B7280"
            >
              {v.label}
            </text>
          </g>
        )
      })}
      {/* Unit label */}
      <text x={0} y={height / 2} fontSize={9} fill="#9CA3AF" transform={`rotate(-90, 8, ${height / 2})`}>
        {unit}
      </text>
    </svg>
  )
}

// ── Donut chart ───────────────────────────────────────────────────────────────
function DonutChart({ passed, failed }: { passed: number; failed: number }) {
  const total = passed + failed
  if (total === 0) return <span style={{ fontSize: 12, color: '#9CA3AF' }}>Sin datos</span>

  const r = 36, cx = 44, cy = 44, stroke = 14
  const circ = 2 * Math.PI * r
  const pctPassed = passed / total
  const pctFailed = 1 - pctPassed
  const dashPassed = pctPassed * circ
  const dashFailed = pctFailed * circ

  return (
    <svg width={88} height={88}>
      {/* Background */}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#F3F4F6" strokeWidth={stroke} />
      {/* Failed arc (starts at top = -90deg) */}
      {failed > 0 && (
        <circle
          cx={cx} cy={cy} r={r} fill="none"
          stroke="#DC2626" strokeWidth={stroke}
          strokeDasharray={`${dashFailed} ${circ}`}
          strokeDashoffset={-(dashPassed * 0)}
          style={{ transform: 'rotate(-90deg)', transformOrigin: '44px 44px' }}
        />
      )}
      {/* Passed arc */}
      {passed > 0 && (
        <circle
          cx={cx} cy={cy} r={r} fill="none"
          stroke="#15803D" strokeWidth={stroke}
          strokeDasharray={`${dashPassed} ${circ}`}
          strokeDashoffset={dashFailed}
          style={{ transform: 'rotate(-90deg)', transformOrigin: '44px 44px' }}
        />
      )}
      {/* Center text */}
      <text x={cx} y={cy - 5} textAnchor="middle" fontSize={14} fontWeight="700" fill="#111827">
        {Math.round(pctPassed * 100)}%
      </text>
      <text x={cx} y={cy + 10} textAnchor="middle" fontSize={9} fill="#6B7280">
        APROBADOS
      </text>
    </svg>
  )
}

// ── Metric card ───────────────────────────────────────────────────────────────
function Card({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div style={{ border: '1px solid #E5E7EB', padding: '10px 14px', background: '#F9FAFB' }}>
      <div style={{ fontSize: 10, color: '#6B7280', textTransform: 'uppercase', marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 17, fontWeight: 700, color: '#374151' }}>{value}</div>
      {sub && <div style={{ fontSize: 10, color: '#9CA3AF', marginTop: 2 }}>{sub}</div>}
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export function TabMetricas({ execution }: { execution: QaExecution }) {
  const m = Array.isArray(execution.metricas)
    ? (execution.metricas as QaMetrics[])[0]
    : execution.metricas

  if (!m) {
    return <p style={{ fontSize: 13, color: '#9CA3AF', padding: 8 }}>Sin métricas disponibles para esta ejecución</p>
  }

  const timeData = [
    { label: 'Mín',   value: m.min_response_time ?? 0, color: '#15803D' },
    { label: 'Prom',  value: m.avg_response_time ?? 0, color: '#1D4ED8' },
    { label: 'Máx',   value: m.max_response_time ?? 0, color: '#DC2626' },
  ]

  const resourceData = [
    { label: 'CPU avg',  value: m.avg_cpu ?? 0, color: '#7C3AED' },
    { label: 'CPU max',  value: m.max_cpu ?? 0, color: '#A78BFA' },
    { label: 'RAM avg',  value: m.avg_ram ?? 0, color: '#0891B2' },
    { label: 'RAM max',  value: m.max_ram ?? 0, color: '#67E8F9' },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Row 1: result donut + cards */}
      <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: '#6B7280', textTransform: 'uppercase', marginBottom: 6 }}>Resultados</div>
          <DonutChart passed={m.success_count} failed={m.fail_count} />
          <div style={{ fontSize: 11, marginTop: 6, display: 'flex', gap: 10, justifyContent: 'center' }}>
            <span><span style={{ color: '#15803D', fontWeight: 700 }}>{m.success_count}</span> apr.</span>
            <span><span style={{ color: '#DC2626', fontWeight: 700 }}>{m.fail_count}</span> fall.</span>
          </div>
        </div>
        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <Card label="Total casos"    value={String(m.total_requests)} />
          <Card label="Tiempo prom."   value={fmt(m.avg_response_time, 'ms')} />
          <Card label="Tiempo máx."    value={fmt(m.max_response_time, 'ms')} />
          <Card label="Tiempo mín."    value={fmt(m.min_response_time, 'ms')} />
        </div>
      </div>

      {/* Row 2: response time bar chart */}
      <div>
        <div style={{ fontSize: 11, color: '#6B7280', textTransform: 'uppercase', marginBottom: 8 }}>
          Tiempos de respuesta (ms)
        </div>
        <div style={{ background: '#F9FAFB', border: '1px solid #E5E7EB', padding: '12px 16px', overflowX: 'auto' }}>
          <BarChart values={timeData} unit="ms" />
        </div>
      </div>

      {/* Row 3: CPU/RAM bar chart + cards */}
      <div>
        <div style={{ fontSize: 11, color: '#6B7280', textTransform: 'uppercase', marginBottom: 8 }}>
          Recursos del sistema
        </div>
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
          <div style={{ background: '#F9FAFB', border: '1px solid #E5E7EB', padding: '12px 16px', overflowX: 'auto' }}>
            <BarChart values={resourceData} unit="%" height={70} />
          </div>
          <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <Card label="CPU prom."  value={fmt(m.avg_cpu, '%')}  sub="% de 1 núcleo" />
            <Card label="CPU máx."   value={fmt(m.max_cpu, '%')} />
            <Card label="RAM prom."  value={fmt(m.avg_ram, 'MB')} />
            <Card label="RAM máx."   value={fmt(m.max_ram, 'MB')} />
          </div>
        </div>
      </div>

    </div>
  )
}
