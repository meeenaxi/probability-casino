import { rand, randInt, rollDie } from '../../lib/rng'
import { birthdayCollision } from '../../lib/probability'

export type ExperimentKind = 'coin' | 'dice' | 'monty' | 'birthday' | 'buffon' | 'pi'

export interface ExperimentResult {
  experimental: number
  theoretical: number
  points: Array<{ trials: number; value: number }>
  /** scatter sample for the π-from-points experiment */
  scatter?: Array<{ x: number; y: number; inside: boolean }>
  unit: 'probability' | 'value'
  domain?: [number, number]
}

function marks(n: number, count = 60): Set<number> {
  const m = new Set<number>()
  for (let i = 1; i <= count; i++) m.add(Math.max(1, Math.round((n * i) / count)))
  m.add(n)
  return m
}

export function runExperiment(
  kind: ExperimentKind,
  n: number,
  param: number,
): ExperimentResult {
  const mk = marks(n)
  const points: Array<{ trials: number; value: number }> = []

  switch (kind) {
    case 'coin': {
      // param = streak length L; success if L flips are all heads → P = 1/2^L
      const theo = 1 / 2 ** param
      let hits = 0
      for (let i = 1; i <= n; i++) {
        let allHeads = true
        for (let f = 0; f < param; f++) if (randInt(2) === 0) allHeads = false
        if (allHeads) hits++
        if (mk.has(i)) points.push({ trials: i, value: hits / i })
      }
      return { experimental: hits / n, theoretical: theo, points, unit: 'probability', domain: [0, Math.max(0.6, theo * 1.5)] }
    }

    case 'dice': {
      // param = target sum
      const combos: Record<number, number> = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 }
      const theo = (combos[param] ?? 0) / 36
      let hits = 0
      for (let i = 1; i <= n; i++) {
        if (rollDie() + rollDie() === param) hits++
        if (mk.has(i)) points.push({ trials: i, value: hits / i })
      }
      return { experimental: hits / n, theoretical: theo, points, unit: 'probability', domain: [0, Math.max(0.3, theo * 1.8)] }
    }

    case 'monty': {
      // param: 1 = switch strategy, 0 = stay strategy
      const switching = param === 1
      let wins = 0
      for (let i = 1; i <= n; i++) {
        const car = randInt(3)
        const pick = randInt(3)
        const won = switching ? pick !== car : pick === car
        if (won) wins++
        if (mk.has(i)) points.push({ trials: i, value: wins / i })
      }
      return { experimental: wins / n, theoretical: switching ? 2 / 3 : 1 / 3, points, unit: 'probability', domain: [0, 1] }
    }

    case 'birthday': {
      // param = group size
      const k = param
      const theo = birthdayCollision(k)
      let hits = 0
      for (let i = 1; i <= n; i++) {
        const seen = new Set<number>()
        let collision = false
        for (let p = 0; p < k; p++) {
          const b = randInt(365)
          if (seen.has(b)) {
            collision = true
            break
          }
          seen.add(b)
        }
        if (collision) hits++
        if (mk.has(i)) points.push({ trials: i, value: hits / i })
      }
      return { experimental: hits / n, theoretical: theo, points, unit: 'probability', domain: [0, 1] }
    }

    case 'buffon': {
      // needle length l = line spacing t = 1; P(cross) = 2/π; π ≈ 2n / crosses
      let crosses = 0
      for (let i = 1; i <= n; i++) {
        const d = rand() * 0.5 // distance of centre to nearest line, [0, t/2]
        const theta = (rand() * Math.PI) / 2
        if (d <= 0.5 * Math.sin(theta)) crosses++
        if (mk.has(i)) points.push({ trials: i, value: crosses > 0 ? (2 * i) / crosses : 0 })
      }
      return {
        experimental: crosses > 0 ? (2 * n) / crosses : 0,
        theoretical: Math.PI,
        points,
        unit: 'value',
        domain: [2.4, 4.0],
      }
    }

    case 'pi': {
      // random points in unit square; fraction inside quarter circle × 4 ≈ π
      let inside = 0
      const scatter: Array<{ x: number; y: number; inside: boolean }> = []
      const sampleCap = 1500
      for (let i = 1; i <= n; i++) {
        const x = rand()
        const y = rand()
        const isIn = x * x + y * y <= 1
        if (isIn) inside++
        if (scatter.length < sampleCap) scatter.push({ x, y, inside: isIn })
        if (mk.has(i)) points.push({ trials: i, value: (4 * inside) / i })
      }
      return {
        experimental: (4 * inside) / n,
        theoretical: Math.PI,
        points,
        scatter,
        unit: 'value',
        domain: [2.6, 3.6],
      }
    }
  }
}
