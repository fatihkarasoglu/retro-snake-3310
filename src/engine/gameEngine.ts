import {
  BONUS_DURATION_TICKS,
  BONUS_TRIGGER_INTERVAL,
  DEFAULT_MODE,
  DEFAULT_SPEED_LEVEL,
  GRID_COLS,
  GRID_ROWS,
  INITIAL_SNAKE_LENGTH,
  MAX_INPUT_QUEUE,
  getBonusPoints,
  getFoodPoints,
} from './constants'
import { getNextPoint, isOppositeDirection, pointsEqual, spawnFreeCell } from './grid'
import type {
  BonusFood,
  Direction,
  GameConfig,
  GameMode,
  GameState,
  GameStatus,
  Point,
  RandomFn,
  SpeedLevel,
} from './types'

function createInitialSnake(cols: number, rows: number): Point[] {
  const centerX = Math.floor(cols / 2)
  const centerY = Math.floor(rows / 2)
  const length = Math.min(INITIAL_SNAKE_LENGTH, Math.max(1, centerX + 1))
  const segments: Point[] = []

  for (let i = 0; i < length; i += 1) {
    segments.push({ x: centerX - i, y: centerY })
  }

  return segments
}

function buildFreshState(
  config: GameConfig,
  status: GameStatus,
  rng: RandomFn = Math.random,
): GameState {
  const snake = createInitialSnake(config.cols, config.rows)
  const food = spawnFreeCell(config.cols, config.rows, snake, rng)

  return {
    cols: config.cols,
    rows: config.rows,
    mode: config.mode,
    speedLevel: config.speedLevel,
    status,
    snake,
    direction: 'RIGHT',
    inputQueue: [],
    food,
    bonusFood: null,
    score: 0,
    foodsEaten: 0,
  }
}

export function createInitialState(
  config: Partial<GameConfig> = {},
  rng: RandomFn = Math.random,
): GameState {
  const resolved: GameConfig = {
    cols: config.cols ?? GRID_COLS,
    rows: config.rows ?? GRID_ROWS,
    mode: config.mode ?? DEFAULT_MODE,
    speedLevel: config.speedLevel ?? DEFAULT_SPEED_LEVEL,
  }

  return buildFreshState(resolved, 'menu', rng)
}

export function startGame(state: GameState, rng: RandomFn = Math.random): GameState {
  return buildFreshState(
    {
      cols: state.cols,
      rows: state.rows,
      mode: state.mode,
      speedLevel: state.speedLevel,
    },
    'playing',
    rng,
  )
}

export function restartGame(state: GameState, rng: RandomFn = Math.random): GameState {
  return startGame(state, rng)
}

export function returnToMenu(state: GameState, rng: RandomFn = Math.random): GameState {
  return buildFreshState(
    {
      cols: state.cols,
      rows: state.rows,
      mode: state.mode,
      speedLevel: state.speedLevel,
    },
    'menu',
    rng,
  )
}

export function pauseGame(state: GameState): GameState {
  if (state.status !== 'playing') {
    return state
  }

  return {
    ...state,
    status: 'paused',
  }
}

export function resumeGame(state: GameState): GameState {
  if (state.status !== 'paused') {
    return state
  }

  return {
    ...state,
    status: 'playing',
  }
}

export function togglePause(state: GameState): GameState {
  if (state.status === 'playing') {
    return pauseGame(state)
  }

  if (state.status === 'paused') {
    return resumeGame(state)
  }

  return state
}

export function setMode(state: GameState, mode: GameMode): GameState {
  if (state.mode === mode || state.status === 'playing' || state.status === 'paused') {
    return state
  }

  return {
    ...state,
    mode,
    bonusFood: mode === 'classic' ? null : state.bonusFood,
  }
}

export function setSpeedLevel(state: GameState, speedLevel: SpeedLevel): GameState {
  if (state.speedLevel === speedLevel) {
    return state
  }

  return {
    ...state,
    speedLevel,
  }
}

export function enqueueDirection(state: GameState, nextDirection: Direction): GameState {
  if (state.status !== 'playing') {
    return state
  }

  if (state.inputQueue.length >= MAX_INPUT_QUEUE) {
    return state
  }

  const lastScheduled = state.inputQueue[state.inputQueue.length - 1] ?? state.direction
  if (nextDirection === lastScheduled || isOppositeDirection(lastScheduled, nextDirection)) {
    return state
  }

  return {
    ...state,
    inputQueue: [...state.inputQueue, nextDirection],
  }
}

export function stepGame(state: GameState, rng: RandomFn = Math.random): GameState {
  if (state.status !== 'playing') {
    return state
  }

  const head = state.snake[0]
  if (!head) {
    return state
  }

  const [queuedDirection, ...remainingQueue] = state.inputQueue
  const direction = queuedDirection ?? state.direction

  const nextHead = getNextPoint(head, direction, state.cols, state.rows, state.mode)
  if (nextHead === null) {
    return {
      ...state,
      status: 'gameover',
      inputQueue: [],
    }
  }

  const ateFood = state.food !== null && pointsEqual(nextHead, state.food)
  const ateBonus = state.bonusFood !== null && pointsEqual(nextHead, state.bonusFood.position)
  const shouldGrow = ateFood

  const bodyToCheck = shouldGrow ? state.snake : state.snake.slice(0, -1)
  const hitSelf = bodyToCheck.some((segment) => pointsEqual(segment, nextHead))
  if (hitSelf) {
    return {
      ...state,
      status: 'gameover',
      inputQueue: [],
    }
  }

  const nextSnake: Point[] = shouldGrow
    ? [nextHead, ...state.snake]
    : [nextHead, ...state.snake.slice(0, -1)]

  let score = state.score
  let foodsEaten = state.foodsEaten
  let nextBonusFood: BonusFood | null = state.bonusFood

  if (ateFood) {
    foodsEaten += 1
    score += getFoodPoints(state.speedLevel)
  }

  if (ateBonus && nextBonusFood !== null) {
    score += getBonusPoints(nextBonusFood.remainingTicks, state.speedLevel)
    nextBonusFood = null
  } else if (nextBonusFood !== null) {
    const decrementedTicks = nextBonusFood.remainingTicks - 1
    nextBonusFood =
      decrementedTicks > 0
        ? {
            ...nextBonusFood,
            remainingTicks: decrementedTicks,
          }
        : null
  }

  const totalCells = state.cols * state.rows
  if (nextSnake.length >= totalCells) {
    return {
      ...state,
      snake: nextSnake,
      direction,
      inputQueue: remainingQueue,
      food: null,
      bonusFood: null,
      score,
      foodsEaten,
      status: 'won',
    }
  }

  let nextFood: Point | null = state.food
  if (ateFood) {
    const occupiedForFood =
      nextBonusFood !== null ? [...nextSnake, nextBonusFood.position] : nextSnake
    nextFood = spawnFreeCell(state.cols, state.rows, occupiedForFood, rng)

    if (nextFood === null && nextBonusFood !== null) {
      nextBonusFood = null
      nextFood = spawnFreeCell(state.cols, state.rows, nextSnake, rng)
    }
  }

  if (ateFood && state.mode === 'wrap' && foodsEaten % BONUS_TRIGGER_INTERVAL === 0) {
    const occupiedForBonus = nextFood !== null ? [...nextSnake, nextFood] : nextSnake
    const bonusPosition = spawnFreeCell(state.cols, state.rows, occupiedForBonus, rng)
    if (bonusPosition !== null) {
      nextBonusFood = {
        position: bonusPosition,
        remainingTicks: BONUS_DURATION_TICKS,
        maxTicks: BONUS_DURATION_TICKS,
      }
    }
  }

  return {
    ...state,
    snake: nextSnake,
    direction,
    inputQueue: remainingQueue,
    food: nextFood,
    bonusFood: nextBonusFood,
    score,
    foodsEaten,
  }
}
