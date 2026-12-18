// Cryptographically-seeded randomness so outcomes are genuinely unbiased.
// Falls back to Math.random only if the Web Crypto API is unavailable.

function cryptoFloat(): number {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const buf = new Uint32Array(1)
    crypto.getRandomValues(buf)
    return buf[0] / 0x100000000 // [0,1)
  }
  return Math.random()
}

/** Uniform float in [0, 1). */
export function rand(): number {
  return cryptoFloat()
}

/** Uniform integer in [0, n) — i.e. 0 .. n-1. Rejection-sampled, so no modulo bias. */
export function randInt(n: number): number {
  if (n <= 0) return 0
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const max = Math.floor(0x100000000 / n) * n
    const buf = new Uint32Array(1)
    let x = 0
    do {
      crypto.getRandomValues(buf)
      x = buf[0]
    } while (x >= max)
    return x % n
  }
  return Math.floor(Math.random() * n)
}

/** Uniform integer in [min, max] inclusive. */
export function randRange(min: number, max: number): number {
  return min + randInt(max - min + 1)
}

/** Roll a single fair six-sided die → 1..6. */
export function rollDie(): number {
  return randRange(1, 6)
}

/** Fisher–Yates shuffle (in place) using unbiased randInt. */
export function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randInt(i + 1)
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/** Pick an index given an array of (not necessarily normalised) weights. */
export function weightedIndex(weights: number[]): number {
  const total = weights.reduce((a, b) => a + b, 0)
  let r = rand() * total
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i]
    if (r < 0) return i
  }
  return weights.length - 1
}
