import { useEffect, useMemo, useState } from 'react'
import { claimBurst, useFx, type FxKind } from '../../store/useFx'
import { sfx } from '../../lib/sound'
import { signedCredits } from '../../lib/format'

const CONFETTI = ['#ff7eb6', '#5ec8ff', '#ffd95e', '#5fe0b7', '#b69cff', '#ff9f6b', '#8c1c2b']

interface P {
  left: number
  delay: number
  dur: number
  dx: string
  rot: string
  size: number
  kind: 'dot' | 'rect' | 'coin'
  color: string
}

function makeParticles(kind: FxKind): P[] {
  const count = kind === 'jackpot' ? 130 : kind === 'big' ? 80 : 40
  return Array.from({ length: count }, (_, i) => {
    const r = Math.random
    const coin = (kind === 'jackpot' || kind === 'big') && i % 3 === 0
    return {
      left: r() * 100,
      delay: r() * (kind === 'jackpot' ? 0.8 : 0.3),
      dur: 1.3 + r() * 1.0,
      dx: `${(r() - 0.5) * 240}px`,
      rot: `${(r() > 0.5 ? 1 : -1) * (360 + r() * 720)}deg`,
      size: coin ? 22 + r() * 10 : 7 + r() * 8,
      kind: coin ? 'coin' : r() > 0.5 ? 'rect' : 'dot',
      color: CONFETTI[Math.floor(r() * CONFETTI.length)],
    }
  })
}

const HEAD: Record<FxKind, string> = {
  win: '🎉 Nice win!',
  big: '🌟 BIG WIN! 🌟',
  jackpot: '💰 JACKPOT! 💰',
  lose: '',
}

/** Full-screen celebration: confetti + coin shower + banner. Also plays the matching sound. */
export function FxLayer() {
  const burst = useFx((s) => s.burst)
  const [live, setLive] = useState<typeof burst>(null)
  const [banner, setBanner] = useState(false)

  useEffect(() => {
    if (!burst || !claimBurst('fx', burst.id)) return
    sfx(burst.kind === 'lose' ? 'lose' : burst.kind)
    if (burst.kind === 'lose') return
    setLive(burst)
    setBanner(true)
    const big = burst.kind === 'jackpot' ? 2 : burst.kind === 'big' ? 1 : 0
    const t1 = window.setTimeout(() => setBanner(false), [1100, 1700, 2400][big])
    const t2 = window.setTimeout(() => setLive(null), [1900, 2600, 3400][big])
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [burst])

  const particles = useMemo(() => (live ? makeParticles(live.kind) : []), [live])
  if (!live) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden>
      {live.kind === 'jackpot' && <div className="absolute inset-0 animate-blink bg-coin-300/40" style={{ background: 'rgba(255,230,120,0.35)' }} />}
      {particles.map((p, i) => (
        <span
          key={i}
          className="absolute top-0 block"
          style={{
            left: `${p.left}%`,
            animation: `fall ${p.dur}s cubic-bezier(.3,.1,.6,1) ${p.delay}s both`,
            ['--dx' as string]: p.dx,
            ['--rot' as string]: p.rot,
          }}
        >
          {p.kind === 'coin' ? (
            <span style={{ fontSize: p.size }}>🪙</span>
          ) : (
            <span
              className="block"
              style={{
                width: p.size,
                height: p.kind === 'rect' ? p.size * 0.5 : p.size,
                borderRadius: p.kind === 'dot' ? '50%' : 2,
                background: p.color,
              }}
            />
          )}
        </span>
      ))}
      <div className="absolute inset-x-0 top-[22%] flex flex-col items-center">
        {banner && <div
          key={live.id}
          className="animate-banner rounded-full border-4 border-coin-400 bg-[#ffffff]/95 px-7 py-3 text-center font-display text-3xl font-bold text-gold-400 shadow-2xl sm:text-5xl"
        >
          {HEAD[live.kind]}
          <div className="candy-text text-2xl sm:text-3xl">{signedCredits(live.amount)}</div>
        </div>}
      </div>
    </div>
  )
}
