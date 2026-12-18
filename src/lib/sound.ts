// Tiny synthesized sound effects (Web Audio) — no audio files, nothing to download.
type Name = 'click' | 'flip' | 'roll' | 'tick' | 'coin' | 'win' | 'big' | 'jackpot' | 'lose'

let ctx: AudioContext | null = null
let muted = (() => {
  try {
    return localStorage.getItem('pc-muted') === '1'
  } catch {
    return false
  }
})()
const listeners = new Set<() => void>()

export const isMuted = () => muted
export function setMuted(m: boolean) {
  muted = m
  try {
    localStorage.setItem('pc-muted', m ? '1' : '0')
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l())
}
export function onMuteChange(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

function ac(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!ctx) ctx = new Ctor()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(c: AudioContext, freq: number, at: number, dur: number, type: OscillatorType, vol: number, slideTo?: number) {
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, c.currentTime + at)
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + at + dur)
  g.gain.setValueAtTime(0.0001, c.currentTime + at)
  g.gain.exponentialRampToValueAtTime(vol, c.currentTime + at + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + at + dur)
  o.connect(g).connect(c.destination)
  o.start(c.currentTime + at)
  o.stop(c.currentTime + at + dur + 0.05)
}

function noise(c: AudioContext, at: number, dur: number, vol: number, freq: number) {
  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const src = c.createBufferSource()
  src.buffer = buf
  const f = c.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = freq
  const g = c.createGain()
  g.gain.value = vol
  src.connect(f).connect(g).connect(c.destination)
  src.start(c.currentTime + at)
}

const NOTES = { C5: 523.25, E5: 659.25, G5: 783.99, C6: 1046.5, E6: 1318.5, G6: 1568 }

export function sfx(name: Name) {
  if (muted) return
  const c = ac()
  if (!c) return
  switch (name) {
    case 'click':
      tone(c, 620, 0, 0.07, 'triangle', 0.12, 900)
      break
    case 'tick':
      tone(c, 1100, 0, 0.04, 'square', 0.05)
      break
    case 'flip':
      noise(c, 0, 0.12, 0.25, 2400)
      break
    case 'roll':
      for (let i = 0; i < 6; i++) tone(c, 300 + Math.random() * 300, i * 0.09, 0.05, 'square', 0.04)
      break
    case 'coin':
      tone(c, 1318, 0, 0.09, 'square', 0.07)
      tone(c, 1760, 0.07, 0.18, 'square', 0.07)
      break
    case 'win':
      ;[NOTES.C5, NOTES.E5, NOTES.G5, NOTES.C6].forEach((f, i) => tone(c, f, i * 0.09, 0.22, 'triangle', 0.16))
      break
    case 'big':
      ;[NOTES.C5, NOTES.E5, NOTES.G5, NOTES.C6, NOTES.E6].forEach((f, i) => tone(c, f, i * 0.08, 0.3, 'triangle', 0.18))
      tone(c, NOTES.G6, 0.45, 0.5, 'sine', 0.1)
      break
    case 'jackpot':
      for (let i = 0; i < 12; i++) {
        tone(c, [NOTES.C5, NOTES.E5, NOTES.G5, NOTES.C6][i % 4] * (i > 7 ? 2 : 1), i * 0.07, 0.25, 'triangle', 0.17)
        tone(c, 1760 + (i % 3) * 330, i * 0.07 + 0.02, 0.12, 'square', 0.04)
      }
      break
    case 'lose':
      tone(c, 330, 0, 0.18, 'sawtooth', 0.07, 260)
      tone(c, 247, 0.16, 0.28, 'sawtooth', 0.07, 180)
      break
  }
}
