import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Nav } from '../../lib/nav'

export function PageHeader({
  nav,
  kicker,
  title,
  subtitle,
  right,
  emoji,
}: {
  nav: Nav
  kicker?: string
  title: string
  subtitle?: string
  right?: ReactNode
  emoji?: string
}) {
  return (
    <div className="mb-5">
      <button
        onClick={() => nav.go('lobby')}
        className="mb-3 inline-flex items-center gap-1 text-sm text-white/50 transition-colors hover:text-gold-300"
      >
        <ChevronLeft size={16} /> Back to lobby
      </button>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          {kicker && <div className="label-muted text-gold-600/80">{kicker}</div>}
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">{emoji && <span className="mr-2 inline-block animate-bouncy">{emoji}</span>}{title}</h1>
          {subtitle && <p className="mt-1 max-w-2xl text-sm text-white/55">{subtitle}</p>}
        </div>
        {right}
      </div>
    </div>
  )
}
