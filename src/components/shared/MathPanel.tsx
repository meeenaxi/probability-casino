import { GraduationCap } from 'lucide-react'
import type { ReactNode } from 'react'

export function MathPanel({
  children,
  title = 'The Mathematics Behind the Game',
}: {
  children: ReactNode
  title?: string
}) {
  return (
    <section className="panel overflow-hidden">
      <header className="flex items-center gap-2.5 border-b border-white/10 bg-gradient-to-r from-gold-600/10 to-transparent px-4 py-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold-600/15 text-gold-400">
          <GraduationCap size={17} />
        </span>
        <h3 className="font-display text-lg font-semibold text-gold-300">{title}</h3>
      </header>
      <div className="space-y-4 p-4 text-sm leading-relaxed text-white/75">{children}</div>
    </section>
  )
}

export function Formula({ children }: { children: ReactNode }) {
  return (
    <div className="my-2 overflow-x-auto rounded-lg border border-gold-600/20 bg-ink-900/70 px-4 py-3 font-mono text-[13px] text-gold-200">
      {children}
    </div>
  )
}

export function KeyFacts({ items }: { items: Array<{ k: string; v: ReactNode }> }) {
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {items.map((it) => (
        <div key={it.k} className="rounded-lg border border-white/10 bg-ink-700/60 px-3 py-2">
          <dt className="label-muted">{it.k}</dt>
          <dd className="mt-0.5 font-mono text-sm font-semibold text-white">{it.v}</dd>
        </div>
      ))}
    </dl>
  )
}
