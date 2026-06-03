import type { ReactNode } from 'react'

interface CardProps {
  title?: string
  children: ReactNode
  className?: string
}

export function Card({ title, children, className = '' }: CardProps) {
  return (
    <div className={`card ${className}`} style={{ background: '#fff', border: '1px solid #E5E7EB', padding: '16px' }}>
      {title && <div className="card-title" style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, color: '#111827' }}>{title}</div>}
      {children}
    </div>
  )
}
