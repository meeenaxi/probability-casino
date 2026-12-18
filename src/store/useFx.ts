import { create } from 'zustand'

export type FxKind = 'win' | 'big' | 'jackpot' | 'lose'

interface FxState {
  burst: { id: number; kind: FxKind; amount: number } | null
  fire: (kind: FxKind, amount: number) => void
}

/** Ephemeral (non-persisted) celebration events consumed by FxLayer + Mascot. */
/** Ids already shown, so a remounted component never replays an old celebration. */
const handled: Record<string, number> = {}
export function claimBurst(consumer: string, id: number): boolean {
  if (handled[consumer] === id) return false
  handled[consumer] = id
  return true
}

export const useFx = create<FxState>((set) => ({
  burst: null,
  fire: (kind, amount) => set({ burst: { id: Date.now() + Math.random(), kind, amount } }),
}))
