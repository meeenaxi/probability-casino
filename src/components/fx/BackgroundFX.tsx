import { useMemo } from 'react'
import { WHEEL_ORDER, colorOf } from '../games/roulette/logic'

const FLOATERS = ['🎲', '🃏', '🍒', '⭐', '🪙', '🎰', '🍀', '♠️', '♥️', '💎', '🎡', '🧮', 'π', '∑', '🎯', '🔔', '♦️', '✨']

/** Big, faint roulette wheel drawn as SVG (rotated by CSS). */
function BigWheel({ className }: { className: string }) {
  const n = WHEEL_ORDER.length
  const seg = 360 / n
  const fill = { red: '#ff7eb6', black: '#13244a', green: '#5fe0b7' } as const
  const arc = (i: number, r1: number, r2: number) => {
    const a0 = ((i * seg - seg / 2) * Math.PI) / 180
    const a1 = ((i * seg + seg / 2) * Math.PI) / 180
    const p = (a: number, r: number) => `${200 + r * Math.sin(a)} ${200 - r * Math.cos(a)}`
    return `M ${p(a0, r1)} A ${r1} ${r1} 0 0 1 ${p(a1, r1)} L ${p(a1, r2)} A ${r2} ${r2} 0 0 0 ${p(a0, r2)} Z`
  }
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden>
      <circle cx="200" cy="200" r="196" fill="none" stroke="#f6c945" strokeWidth="6" />
      {WHEEL_ORDER.map((num, i) => (
        <path key={i} d={arc(i, 190, 130)} fill={fill[colorOf(num) as keyof typeof fill]} />
      ))}
      <circle cx="200" cy="200" r="124" fill="#fff" stroke="#f6c945" strokeWidth="4" />
      {Array.from({ length: 8 }, (_, i) => (
        <line key={i} x1="200" y1="200" x2={200 + 120 * Math.sin((i * Math.PI) / 4)} y2={200 - 120 * Math.cos((i * Math.PI) / 4)} stroke="#f6c945" strokeWidth="5" strokeLinecap="round" />
      ))}
      <circle cx="200" cy="200" r="22" fill="#f6c945" />
    </svg>
  )
}

/** Fixed, non-interactive backdrop: spinning roulette wheels + drifting emoji + candy blobs. */
export function BackgroundFX() {
  const items = useMemo(
    () =>
      FLOATERS.map((g, i) => ({
        g,
        left: (i * 53 + 7) % 96,
        size: 22 + ((i * 17) % 26),
        dur: 28 + ((i * 7) % 22),
        delay: -((i * 5.3) % 30),
        sx: ((i % 2 ? 1 : -1) * (20 + ((i * 11) % 50))) + 'px',
      })),
    [],
  )
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
      <BigWheel className="absolute -right-40 -top-40 h-[560px] w-[560px] animate-spinslow opacity-[0.12]" />
      <BigWheel className="absolute -bottom-52 -left-44 h-[640px] w-[640px] animate-spinslowrev opacity-[0.12]" />
      {items.map((it, i) => (
        <span
          key={i}
          className="absolute bottom-[-60px] select-none font-display font-bold text-white/30"
          style={{
            left: `${it.left}%`,
            fontSize: it.size,
            animation: `drift ${it.dur}s linear ${it.delay}s infinite`,
            ['--sx' as string]: it.sx,
            opacity: 0.55,
          }}
        >
          {it.g}
        </span>
      ))}
    </div>
  )
}
