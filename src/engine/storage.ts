import type { GameMode } from './types'

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

const HIGH_SCORE_KEYS: Readonly<Record<GameMode, string>> = {
  classic: 'snake3310:highScore:classic',
  wrap: 'snake3310:highScore:wrap',
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      return globalThis.localStorage
    }
    return null
  } catch {
    return null
  }
}

function parseStoredScore(raw: string | null): number {
  if (raw === null || !/^\d+$/.test(raw.trim())) {
    return 0
  }

  const parsed = Number.parseInt(raw.trim(), 10)
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : 0
}

function sanitizeScore(score: number): number {
  if (!Number.isFinite(score) || score <= 0) {
    return 0
  }

  return Math.floor(score)
}

export function getHighScoreStorageKey(mode: GameMode): string {
  return HIGH_SCORE_KEYS[mode]
}

export function loadHighScore(mode: GameMode, storage?: StorageLike | null): number {
  const target = storage === undefined ? getDefaultStorage() : storage
  if (!target) {
    return 0
  }

  try {
    return parseStoredScore(target.getItem(HIGH_SCORE_KEYS[mode]))
  } catch {
    return 0
  }
}

export function saveHighScore(
  mode: GameMode,
  score: number,
  storage?: StorageLike | null,
): number {
  const sanitized = sanitizeScore(score)
  const current = loadHighScore(mode, storage)
  const best = Math.max(current, sanitized)

  if (best <= current) {
    return current
  }

  const target = storage === undefined ? getDefaultStorage() : storage
  if (!target) {
    return best
  }

  try {
    target.setItem(HIGH_SCORE_KEYS[mode], String(best))
  } catch {
    return best
  }

  return best
}

export function loadAllHighScores(storage?: StorageLike | null): Record<GameMode, number> {
  return {
    classic: loadHighScore('classic', storage),
    wrap: loadHighScore('wrap', storage),
  }
}
