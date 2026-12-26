import { DIRECTION_DELTAS, pointsEqual, type BonusFood, type Direction, type GameState, type Point } from '../engine'

export const CELL_SIZE = 12
export const BOARD_OFFSET = 4

const LCD_BG = '#9BBC0F'
const LCD_GRID = '#8EAD0E'
const LCD_INK = '#0F380F'

export interface LogicalDimensions {
  readonly width: number
  readonly height: number
}

export function getLogicalDimensions(cols: number, rows: number): LogicalDimensions {
  return {
    width: cols * CELL_SIZE + BOARD_OFFSET * 2,
    height: rows * CELL_SIZE + BOARD_OFFSET * 2,
  }
}

function getAdjacentDelta(from: Point, to: Point): Point | null {
  const dx = to.x - from.x
  const dy = to.y - from.y
  if (Math.abs(dx) + Math.abs(dy) === 1) {
    return { x: dx, y: dy }
  }
  return null
}

function getWrappedDelta(from: Point, to: Point, cols: number, rows: number): Point {
  const direct = getAdjacentDelta(from, to)
  if (direct) {
    return direct
  }

  let dx = to.x - from.x
  let dy = to.y - from.y

  if (dx > 1) {
    dx = -1
  } else if (dx < -1) {
    dx = 1
  }

  if (dy > 1) {
    dy = -1
  } else if (dy < -1) {
    dy = 1
  }

  if (cols > 0 && rows > 0) {
    return { x: Math.sign(dx), y: Math.sign(dy) }
  }

  return { x: 0, y: 0 }
}

function drawPassiveGrid(ctx: CanvasRenderingContext2D, cols: number, rows: number): void {
  ctx.fillStyle = LCD_GRID
  for (let row = 0; row < rows; row += 1) {
    const py = BOARD_OFFSET + row * CELL_SIZE
    for (let col = 0; col < cols; col += 1) {
      const px = BOARD_OFFSET + col * CELL_SIZE
      ctx.fillRect(px + 5, py + 5, 2, 2)
    }
  }
}

function drawPlayfieldBorder(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  mode: GameState['mode'],
): void {
  const x = 2
  const y = 2
  const w = width - 4
  const h = height - 4

  ctx.fillStyle = LCD_INK

  if (mode === 'classic') {
    ctx.fillRect(x, y, w, 1)
    ctx.fillRect(x, y + h - 1, w, 1)
    ctx.fillRect(x, y, 1, h)
    ctx.fillRect(x + w - 1, y, 1, h)
    return
  }

  for (let cx = x; cx < x + w; cx += 6) {
    const segW = Math.min(3, x + w - cx)
    ctx.fillRect(cx, y, segW, 1)
    ctx.fillRect(cx, y + h - 1, segW, 1)
  }

  for (let cy = y; cy < y + h; cy += 6) {
    const segH = Math.min(3, y + h - cy)
    ctx.fillRect(x, cy, 1, segH)
    ctx.fillRect(x + w - 1, cy, 1, segH)
  }
}

function drawNormalFood(ctx: CanvasRenderingContext2D, point: Point): void {
  const px = BOARD_OFFSET + point.x * CELL_SIZE
  const py = BOARD_OFFSET + point.y * CELL_SIZE

  ctx.fillStyle = LCD_INK
  ctx.fillRect(px + 4, py + 1, 4, 3)
  ctx.fillRect(px + 4, py + 8, 4, 3)
  ctx.fillRect(px + 1, py + 4, 3, 4)
  ctx.fillRect(px + 8, py + 4, 3, 4)

  ctx.fillStyle = LCD_BG
  ctx.fillRect(px + 4, py + 4, 4, 4)
  ctx.fillStyle = LCD_INK
  ctx.fillRect(px + 5, py + 5, 2, 2)
}

function drawBonusFood(ctx: CanvasRenderingContext2D, bonus: BonusFood): void {
  const px = BOARD_OFFSET + bonus.position.x * CELL_SIZE
  const py = BOARD_OFFSET + bonus.position.y * CELL_SIZE
  const altFrame = bonus.remainingTicks % 2 === 1

  ctx.fillStyle = LCD_INK
  ctx.fillRect(px + 3, py + 2, 6, 8)
  ctx.fillRect(px + 2, py + 3, 8, 6)

  if (altFrame) {
    ctx.fillRect(px + 1, py + 1, 2, 2)
    ctx.fillRect(px + 9, py + 1, 2, 2)
    ctx.fillRect(px, py + 5, 2, 2)
    ctx.fillRect(px + 10, py + 5, 2, 2)
    ctx.fillRect(px + 1, py + 9, 2, 2)
    ctx.fillRect(px + 9, py + 9, 2, 2)
  } else {
    ctx.fillRect(px + 2, py, 2, 2)
    ctx.fillRect(px + 8, py, 2, 2)
    ctx.fillRect(px, py + 4, 2, 4)
    ctx.fillRect(px + 10, py + 4, 2, 4)
    ctx.fillRect(px + 2, py + 10, 2, 2)
    ctx.fillRect(px + 8, py + 10, 2, 2)
  }

  ctx.fillStyle = LCD_BG
  ctx.fillRect(px + 4, py + 4, 1, 2)
  ctx.fillRect(px + 7, py + 4, 1, 2)
  ctx.fillRect(px + 5, py + 7, 2, 1)
}

function drawBridge(ctx: CanvasRenderingContext2D, px: number, py: number, delta: Point): void {
  ctx.fillStyle = LCD_INK
  if (delta.x === 1) {
    ctx.fillRect(px + 10, py + 2, 2, 8)
  } else if (delta.x === -1) {
    ctx.fillRect(px, py + 2, 2, 8)
  } else if (delta.y === 1) {
    ctx.fillRect(px + 2, py + 10, 8, 2)
  } else if (delta.y === -1) {
    ctx.fillRect(px + 2, py, 8, 2)
  }
}

function isFoodNearHead(state: GameState): boolean {
  const head = state.snake[0]
  if (!head) {
    return false
  }

  const delta = DIRECTION_DELTAS[state.direction]
  const aheadOne: Point = { x: head.x + delta.x, y: head.y + delta.y }
  const aheadTwo: Point = { x: head.x + delta.x * 2, y: head.y + delta.y * 2 }

  if (state.food && (pointsEqual(aheadOne, state.food) || pointsEqual(aheadTwo, state.food))) {
    return true
  }

  if (
    state.bonusFood &&
    (pointsEqual(aheadOne, state.bonusFood.position) ||
      pointsEqual(aheadTwo, state.bonusFood.position))
  ) {
    return true
  }

  return false
}

function drawSnakeHead(
  ctx: CanvasRenderingContext2D,
  head: Point,
  neck: Point | undefined,
  direction: Direction,
  mouthOpen: boolean,
): void {
  const px = BOARD_OFFSET + head.x * CELL_SIZE
  const py = BOARD_OFFSET + head.y * CELL_SIZE

  ctx.fillStyle = LCD_INK
  ctx.fillRect(px + 1, py + 2, 10, 8)
  ctx.fillRect(px + 2, py + 1, 8, 10)

  if (neck) {
    const neckDelta = getAdjacentDelta(head, neck)
    if (neckDelta) {
      drawBridge(ctx, px, py, neckDelta)
    }
  }

  ctx.fillStyle = LCD_BG
  if (direction === 'RIGHT') {
    ctx.fillRect(px + 6, py + 3, 2, 2)
    ctx.fillRect(px + 6, py + 7, 2, 2)
    if (mouthOpen) {
      ctx.fillRect(px + 9, py + 5, 2, 2)
    }
  } else if (direction === 'LEFT') {
    ctx.fillRect(px + 4, py + 3, 2, 2)
    ctx.fillRect(px + 4, py + 7, 2, 2)
    if (mouthOpen) {
      ctx.fillRect(px + 1, py + 5, 2, 2)
    }
  } else if (direction === 'UP') {
    ctx.fillRect(px + 3, py + 4, 2, 2)
    ctx.fillRect(px + 7, py + 4, 2, 2)
    if (mouthOpen) {
      ctx.fillRect(px + 5, py + 1, 2, 2)
    }
  } else {
    ctx.fillRect(px + 3, py + 6, 2, 2)
    ctx.fillRect(px + 7, py + 6, 2, 2)
    if (mouthOpen) {
      ctx.fillRect(px + 5, py + 9, 2, 2)
    }
  }
}

function drawSnakeBodySegment(
  ctx: CanvasRenderingContext2D,
  segment: Point,
  prev: Point | undefined,
  next: Point | undefined,
  index: number,
): void {
  const px = BOARD_OFFSET + segment.x * CELL_SIZE
  const py = BOARD_OFFSET + segment.y * CELL_SIZE

  ctx.fillStyle = LCD_INK
  ctx.fillRect(px + 2, py + 1, 8, 10)
  ctx.fillRect(px + 1, py + 2, 10, 8)

  if (prev) {
    const prevDelta = getAdjacentDelta(segment, prev)
    if (prevDelta) {
      drawBridge(ctx, px, py, prevDelta)
    }
  }

  if (next) {
    const nextDelta = getAdjacentDelta(segment, next)
    if (nextDelta) {
      drawBridge(ctx, px, py, nextDelta)
    }
  }

  ctx.fillStyle = LCD_BG
  if (index % 2 === 1) {
    ctx.fillRect(px + 5, py + 5, 2, 2)
  } else {
    ctx.fillRect(px + 4, py + 4, 1, 1)
    ctx.fillRect(px + 7, py + 7, 1, 1)
  }
}

function drawSnakeTail(
  ctx: CanvasRenderingContext2D,
  tail: Point,
  prev: Point,
  cols: number,
  rows: number,
): void {
  const px = BOARD_OFFSET + tail.x * CELL_SIZE
  const py = BOARD_OFFSET + tail.y * CELL_SIZE
  const toPrev = getWrappedDelta(tail, prev, cols, rows)

  ctx.fillStyle = LCD_INK
  if (toPrev.x === 1) {
    ctx.fillRect(px + 2, py + 4, 4, 4)
    ctx.fillRect(px + 6, py + 3, 4, 6)
    if (getAdjacentDelta(tail, prev)) {
      ctx.fillRect(px + 10, py + 3, 2, 6)
    }
  } else if (toPrev.x === -1) {
    ctx.fillRect(px + 6, py + 4, 4, 4)
    ctx.fillRect(px + 2, py + 3, 4, 6)
    if (getAdjacentDelta(tail, prev)) {
      ctx.fillRect(px, py + 3, 2, 6)
    }
  } else if (toPrev.y === 1) {
    ctx.fillRect(px + 4, py + 2, 4, 4)
    ctx.fillRect(px + 3, py + 6, 6, 4)
    if (getAdjacentDelta(tail, prev)) {
      ctx.fillRect(px + 3, py + 10, 6, 2)
    }
  } else {
    ctx.fillRect(px + 4, py + 6, 4, 4)
    ctx.fillRect(px + 3, py + 2, 6, 4)
    if (getAdjacentDelta(tail, prev)) {
      ctx.fillRect(px + 3, py, 6, 2)
    }
  }
}

export function renderLcdBoard(ctx: CanvasRenderingContext2D, state: GameState): void {
  const { width, height } = getLogicalDimensions(state.cols, state.rows)

  ctx.imageSmoothingEnabled = false
  ctx.fillStyle = LCD_BG
  ctx.fillRect(0, 0, width, height)

  drawPassiveGrid(ctx, state.cols, state.rows)
  drawPlayfieldBorder(ctx, width, height, state.mode)

  if (state.food) {
    drawNormalFood(ctx, state.food)
  }

  if (state.bonusFood) {
    drawBonusFood(ctx, state.bonusFood)
  }

  const mouthOpen = state.status === 'playing' && isFoodNearHead(state)

  for (let i = state.snake.length - 1; i >= 0; i -= 1) {
    const segment = state.snake[i]
    if (!segment) {
      continue
    }

    if (i === 0) {
      drawSnakeHead(ctx, segment, state.snake[1], state.direction, mouthOpen)
    } else if (i === state.snake.length - 1) {
      const prev = state.snake[i - 1]
      if (prev) {
        drawSnakeTail(ctx, segment, prev, state.cols, state.rows)
      }
    } else {
      drawSnakeBodySegment(ctx, segment, state.snake[i - 1], state.snake[i + 1], i)
    }
  }
}
