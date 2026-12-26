import { DIRECTION_DELTAS } from './constants'
import type { Direction, GameMode, Point, RandomFn } from './types'

const OPPOSITE_DIRECTIONS: Readonly<Record<Direction, Direction>> = {
  UP: 'DOWN',
  DOWN: 'UP',
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
}

export function pointsEqual(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y
}

export function isOppositeDirection(a: Direction, b: Direction): boolean {
  return OPPOSITE_DIRECTIONS[a] === b
}

export function isOutOfBounds(point: Point, cols: number, rows: number): boolean {
  return point.x < 0 || point.x >= cols || point.y < 0 || point.y >= rows
}

export function getNextPoint(
  head: Point,
  direction: Direction,
  cols: number,
  rows: number,
  mode: GameMode,
): Point | null {
  const delta = DIRECTION_DELTAS[direction]
  const rawX = head.x + delta.x
  const rawY = head.y + delta.y

  if (mode === 'classic') {
    const candidate: Point = { x: rawX, y: rawY }
    return isOutOfBounds(candidate, cols, rows) ? null : candidate
  }

  return {
    x: (rawX + cols) % cols,
    y: (rawY + rows) % rows,
  }
}

export function spawnFreeCell(
  cols: number,
  rows: number,
  occupied: readonly Point[],
  rng: RandomFn = Math.random,
): Point | null {
  const occupiedKeys = new Set<number>()
  for (const point of occupied) {
    occupiedKeys.add(point.y * cols + point.x)
  }

  const freeCells: Point[] = []
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      if (!occupiedKeys.has(y * cols + x)) {
        freeCells.push({ x, y })
      }
    }
  }

  if (freeCells.length === 0) {
    return null
  }

  const raw = rng()
  const clamped = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.999999999999) : 0
  const index = Math.floor(clamped * freeCells.length)
  return freeCells[index] ?? null
}
