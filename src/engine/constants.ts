import type { Direction, GameMode, Point, SpeedLevel } from './types'

export const GRID_COLS = 21
export const GRID_ROWS = 15
export const INITIAL_SNAKE_LENGTH = 3
export const MAX_INPUT_QUEUE = 2
export const BONUS_TRIGGER_INTERVAL = 5
export const BONUS_DURATION_TICKS = 25

export const DEFAULT_MODE: GameMode = 'classic'
export const DEFAULT_SPEED_LEVEL: SpeedLevel = 5

export const SPEED_LEVELS: readonly SpeedLevel[] = [1, 2, 3, 4, 5, 6, 7, 8, 9]

export const SPEED_TICK_MS: Readonly<Record<SpeedLevel, number>> = {
  1: 260,
  2: 235,
  3: 210,
  4: 185,
  5: 160,
  6: 135,
  7: 110,
  8: 85,
  9: 60,
}

export const DIRECTION_DELTAS: Readonly<Record<Direction, Point>> = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
}

export function getTickIntervalMs(speedLevel: SpeedLevel): number {
  return SPEED_TICK_MS[speedLevel]
}

export function getFoodPoints(speedLevel: SpeedLevel): number {
  return speedLevel
}

export function getBonusPoints(remainingTicks: number, speedLevel: SpeedLevel): number {
  return Math.max(1, remainingTicks) * speedLevel
}
