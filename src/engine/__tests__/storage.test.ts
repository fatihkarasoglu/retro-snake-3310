import { describe, expect, it } from 'vitest'
import {
  getHighScoreStorageKey,
  loadAllHighScores,
  loadHighScore,
  saveHighScore,
  type StorageLike,
} from '../index'

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>()
  return {
    getItem(key: string): string | null {
      return store.get(key) ?? null
    },
    setItem(key: string, value: string): void {
      store.set(key, value)
    },
  }
}

function createThrowingStorage(): StorageLike {
  return {
    getItem(): string | null {
      throw new Error('Storage access denied')
    },
    setItem(): void {
      throw new Error('Quota exceeded')
    },
  }
}

describe('storage', () => {
  it('stores and loads high scores independently per game mode', () => {
    const storage = createMemoryStorage()

    expect(loadAllHighScores(storage)).toEqual({ classic: 0, wrap: 0 })

    expect(saveHighScore('classic', 42, storage)).toBe(42)
    expect(saveHighScore('wrap', 120, storage)).toBe(120)

    expect(loadHighScore('classic', storage)).toBe(42)
    expect(loadHighScore('wrap', storage)).toBe(120)
    expect(loadAllHighScores(storage)).toEqual({ classic: 42, wrap: 120 })
  })

  it('does not overwrite a higher existing score with a lower score', () => {
    const storage = createMemoryStorage()

    expect(saveHighScore('classic', 95, storage)).toBe(95)
    expect(saveHighScore('classic', 50, storage)).toBe(95)
    expect(loadHighScore('classic', storage)).toBe(95)
  })

  it('falls back safely to 0 on invalid or corrupted stored values', () => {
    const storage = createMemoryStorage()

    storage.setItem(getHighScoreStorageKey('classic'), 'not-a-number')
    storage.setItem(getHighScoreStorageKey('wrap'), '-25')

    expect(loadHighScore('classic', storage)).toBe(0)
    expect(loadHighScore('wrap', storage)).toBe(0)
  })

  it('guards against storage errors without throwing', () => {
    const throwingStorage = createThrowingStorage()

    expect(loadHighScore('classic', throwingStorage)).toBe(0)
    expect(saveHighScore('wrap', 75, throwingStorage)).toBe(75)
    expect(loadAllHighScores(throwingStorage)).toEqual({ classic: 0, wrap: 0 })
  })
})
