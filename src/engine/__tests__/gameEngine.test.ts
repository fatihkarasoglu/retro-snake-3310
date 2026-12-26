import { describe, expect, it } from 'vitest'
import {
  BONUS_DURATION_TICKS,
  BONUS_TRIGGER_INTERVAL,
  GRID_COLS,
  GRID_ROWS,
  MAX_INPUT_QUEUE,
  SPEED_LEVELS,
  createInitialState,
  enqueueDirection,
  getBonusPoints,
  getFoodPoints,
  getTickIntervalMs,
  pauseGame,
  pointsEqual,
  restartGame,
  resumeGame,
  returnToMenu,
  setMode,
  setSpeedLevel,
  spawnFreeCell,
  startGame,
  stepGame,
  togglePause,
  type GameState,
  type Point,
} from '../index'

const zeroRng = () => 0

function makePlayingState(overrides: Partial<GameState> = {}): GameState {
  const base = startGame(createInitialState({ mode: 'classic', speedLevel: 5 }, zeroRng), zeroRng)
  return {
    ...base,
    ...overrides,
  }
}

describe('gameEngine', () => {
  it('initializes centered snake on a 21x15 grid in menu status', () => {
    const state = createInitialState({}, zeroRng)

    expect(state.cols).toBe(GRID_COLS)
    expect(state.rows).toBe(GRID_ROWS)
    expect(state.status).toBe('menu')
    expect(state.snake).toEqual([
      { x: 10, y: 7 },
      { x: 9, y: 7 },
      { x: 8, y: 7 },
    ])
    expect(state.food).not.toBeNull()
    expect(state.snake.some((segment) => state.food !== null && pointsEqual(segment, state.food))).toBe(false)
  })

  it('buffers up to 2 valid turns within one tick and prevents instant self-reversal death', () => {
    let state = makePlayingState({
      snake: [
        { x: 10, y: 7 },
        { x: 9, y: 7 },
        { x: 8, y: 7 },
      ],
      direction: 'RIGHT',
      food: { x: 0, y: 0 },
    })

    state = enqueueDirection(state, 'UP')
    state = enqueueDirection(state, 'LEFT')
    state = enqueueDirection(state, 'DOWN')

    expect(state.inputQueue).toEqual(['UP', 'LEFT'])
    expect(state.inputQueue.length).toBe(MAX_INPUT_QUEUE)

    state = stepGame(state, zeroRng)
    expect(state.status).toBe('playing')
    expect(state.direction).toBe('UP')
    expect(state.snake[0]).toEqual({ x: 10, y: 6 })
    expect(state.inputQueue).toEqual(['LEFT'])

    state = stepGame(state, zeroRng)
    expect(state.status).toBe('playing')
    expect(state.direction).toBe('LEFT')
    expect(state.snake[0]).toEqual({ x: 9, y: 6 })
    expect(state.inputQueue).toEqual([])
  })

  it('rejects direct reverse and duplicate direction inputs', () => {
    let state = makePlayingState({ direction: 'RIGHT' })

    state = enqueueDirection(state, 'LEFT')
    expect(state.inputQueue).toEqual([])

    state = enqueueDirection(state, 'RIGHT')
    expect(state.inputQueue).toEqual([])

    state = enqueueDirection(state, 'UP')
    state = enqueueDirection(state, 'UP')
    state = enqueueDirection(state, 'DOWN')
    expect(state.inputQueue).toEqual(['UP'])
  })

  it('ends game early on classic wall collision without moving snake out of bounds', () => {
    const cases: Array<{ head: Point; tail: Point; direction: GameState['direction'] }> = [
      { head: { x: GRID_COLS - 1, y: 5 }, tail: { x: GRID_COLS - 2, y: 5 }, direction: 'RIGHT' },
      { head: { x: 0, y: 5 }, tail: { x: 1, y: 5 }, direction: 'LEFT' },
      { head: { x: 5, y: 0 }, tail: { x: 5, y: 1 }, direction: 'UP' },
      { head: { x: 5, y: GRID_ROWS - 1 }, tail: { x: 5, y: GRID_ROWS - 2 }, direction: 'DOWN' },
    ]

    for (const testCase of cases) {
      const initialSnake = [testCase.head, testCase.tail]
      const state = makePlayingState({
        mode: 'classic',
        snake: initialSnake,
        direction: testCase.direction,
        food: { x: 10, y: 10 },
      })

      const next = stepGame(state, zeroRng)
      expect(next.status).toBe('gameover')
      expect(next.snake).toEqual(initialSnake)
      for (const segment of next.snake) {
        expect(segment.x).toBeGreaterThanOrEqual(0)
        expect(segment.x).toBeLessThan(GRID_COLS)
        expect(segment.y).toBeGreaterThanOrEqual(0)
        expect(segment.y).toBeLessThan(GRID_ROWS)
      }
    }
  })

  it('wraps smoothly across all four edges in wrap mode', () => {
    const cases: Array<{
      head: Point
      tail: Point
      direction: GameState['direction']
      expectedHead: Point
    }> = [
      {
        head: { x: GRID_COLS - 1, y: 5 },
        tail: { x: GRID_COLS - 2, y: 5 },
        direction: 'RIGHT',
        expectedHead: { x: 0, y: 5 },
      },
      {
        head: { x: 0, y: 5 },
        tail: { x: 1, y: 5 },
        direction: 'LEFT',
        expectedHead: { x: GRID_COLS - 1, y: 5 },
      },
      {
        head: { x: 5, y: 0 },
        tail: { x: 5, y: 1 },
        direction: 'UP',
        expectedHead: { x: 5, y: GRID_ROWS - 1 },
      },
      {
        head: { x: 5, y: GRID_ROWS - 1 },
        tail: { x: 5, y: GRID_ROWS - 2 },
        direction: 'DOWN',
        expectedHead: { x: 5, y: 0 },
      },
    ]

    for (const testCase of cases) {
      const state = makePlayingState({
        mode: 'wrap',
        snake: [testCase.head, testCase.tail],
        direction: testCase.direction,
        food: { x: 10, y: 10 },
      })

      const next = stepGame(state, zeroRng)
      expect(next.status).toBe('playing')
      expect(next.snake[0]).toEqual(testCase.expectedHead)
    }
  })

  it('spawns food only on unoccupied cells including when only one cell remains', () => {
    const occupied: Point[] = []
    for (let y = 0; y < 3; y += 1) {
      for (let x = 0; x < 3; x += 1) {
        if (!(x === 2 && y === 1)) {
          occupied.push({ x, y })
        }
      }
    }

    const spawned = spawnFreeCell(3, 3, occupied, () => 0.75)
    expect(spawned).toEqual({ x: 2, y: 1 })
    expect(spawnFreeCell(3, 3, [...occupied, { x: 2, y: 1 }], zeroRng)).toBeNull()
  })

  it('spawns timed bonus food every 5 foods in wrap mode and removes it on expiration', () => {
    let state = makePlayingState({
      mode: 'wrap',
      speedLevel: 6,
      foodsEaten: BONUS_TRIGGER_INTERVAL - 1,
      snake: [
        { x: 5, y: 5 },
        { x: 4, y: 5 },
        { x: 3, y: 5 },
      ],
      direction: 'RIGHT',
      food: { x: 6, y: 5 },
      bonusFood: null,
    })

    state = stepGame(state, zeroRng)
    expect(state.foodsEaten).toBe(BONUS_TRIGGER_INTERVAL)
    expect(state.score).toBe(getFoodPoints(6))
    expect(state.bonusFood).not.toBeNull()
    expect(state.bonusFood?.remainingTicks).toBe(BONUS_DURATION_TICKS)
    expect(state.bonusFood?.maxTicks).toBe(BONUS_DURATION_TICKS)
    expect(
      state.food !== null &&
        state.bonusFood !== null &&
        pointsEqual(state.food, state.bonusFood.position),
    ).toBe(false)
    expect(
      state.snake.some(
        (segment) => state.bonusFood !== null && pointsEqual(segment, state.bonusFood.position),
      ),
    ).toBe(false)

    state = {
      ...state,
      food: { x: 20, y: 14 },
      bonusFood: {
        position: { x: 20, y: 13 },
        remainingTicks: 3,
        maxTicks: BONUS_DURATION_TICKS,
      },
    }

    state = stepGame(state, zeroRng)
    expect(state.bonusFood?.remainingTicks).toBe(2)

    state = stepGame(state, zeroRng)
    expect(state.bonusFood?.remainingTicks).toBe(1)

    state = stepGame(state, zeroRng)
    expect(state.bonusFood).toBeNull()
  })

  it('awards extra points when eating active bonus food and never spawns bonus food in classic mode', () => {
    const wrapState = makePlayingState({
      mode: 'wrap',
      speedLevel: 7,
      snake: [
        { x: 5, y: 5 },
        { x: 4, y: 5 },
        { x: 3, y: 5 },
      ],
      direction: 'RIGHT',
      food: { x: 0, y: 0 },
      bonusFood: {
        position: { x: 6, y: 5 },
        remainingTicks: 10,
        maxTicks: BONUS_DURATION_TICKS,
      },
    })

    const afterBonus = stepGame(wrapState, zeroRng)
    expect(afterBonus.bonusFood).toBeNull()
    expect(afterBonus.score).toBe(getBonusPoints(10, 7))
    expect(afterBonus.snake.length).toBe(3)

    const classicState = makePlayingState({
      mode: 'classic',
      foodsEaten: BONUS_TRIGGER_INTERVAL - 1,
      snake: [
        { x: 5, y: 5 },
        { x: 4, y: 5 },
        { x: 3, y: 5 },
      ],
      direction: 'RIGHT',
      food: { x: 6, y: 5 },
    })

    const afterClassicFifthFood = stepGame(classicState, zeroRng)
    expect(afterClassicFifthFood.foodsEaten).toBe(BONUS_TRIGGER_INTERVAL)
    expect(afterClassicFifthFood.bonusFood).toBeNull()
  })

  it('detects self-collision and allows stepping into vacating tail when not growing', () => {
    const colliding = makePlayingState({
      snake: [
        { x: 5, y: 5 },
        { x: 6, y: 5 },
        { x: 6, y: 6 },
        { x: 5, y: 6 },
        { x: 4, y: 6 },
        { x: 4, y: 5 },
      ],
      direction: 'DOWN',
      food: { x: 0, y: 0 },
    })

    const afterCollision = stepGame(colliding, zeroRng)
    expect(afterCollision.status).toBe('gameover')
    expect(afterCollision.snake).toEqual(colliding.snake)

    const chasingTail = makePlayingState({
      snake: [
        { x: 5, y: 5 },
        { x: 6, y: 5 },
        { x: 6, y: 6 },
        { x: 5, y: 6 },
      ],
      direction: 'DOWN',
      food: { x: 0, y: 0 },
    })

    const afterTailStep = stepGame(chasingTail, zeroRng)
    expect(afterTailStep.status).toBe('playing')
    expect(afterTailStep.snake[0]).toEqual({ x: 5, y: 6 })
  })

  it('transitions to won state without crashing when the board is completely filled', () => {
    const state = makePlayingState({
      cols: 2,
      rows: 2,
      mode: 'classic',
      speedLevel: 5,
      snake: [
        { x: 0, y: 0 },
        { x: 0, y: 1 },
        { x: 1, y: 1 },
      ],
      direction: 'RIGHT',
      food: { x: 1, y: 0 },
    })

    const wonState = stepGame(state, zeroRng)
    expect(wonState.status).toBe('won')
    expect(wonState.snake.length).toBe(4)
    expect(wonState.food).toBeNull()
    expect(wonState.bonusFood).toBeNull()
    expect(stepGame(wonState, zeroRng)).toEqual(wonState)
  })

  it('handles pause, resume, restart, mode, speed level, and deterministic tick intervals', () => {
    let state = createInitialState({ mode: 'classic', speedLevel: 3 }, zeroRng)
    state = setMode(state, 'wrap')
    state = setSpeedLevel(state, 8)
    expect(state.mode).toBe('wrap')
    expect(state.speedLevel).toBe(8)

    state = startGame(state, zeroRng)
    expect(state.status).toBe('playing')

    state = pauseGame(state)
    expect(state.status).toBe('paused')
    expect(stepGame(state, zeroRng)).toEqual(state)
    expect(enqueueDirection(state, 'UP')).toEqual(state)

    state = resumeGame(state)
    expect(state.status).toBe('playing')

    state = togglePause(state)
    expect(state.status).toBe('paused')
    state = togglePause(state)
    expect(state.status).toBe('playing')

    const stepped = stepGame(state, zeroRng)
    const restarted = restartGame(stepped, zeroRng)
    expect(restarted.status).toBe('playing')
    expect(restarted.mode).toBe('wrap')
    expect(restarted.speedLevel).toBe(8)
    expect(restarted.score).toBe(0)
    expect(restarted.foodsEaten).toBe(0)

    const menuState = returnToMenu(restarted, zeroRng)
    expect(menuState.status).toBe('menu')

    for (let i = 1; i < SPEED_LEVELS.length; i += 1) {
      const prev = SPEED_LEVELS[i - 1]
      const current = SPEED_LEVELS[i]
      if (prev !== undefined && current !== undefined) {
        expect(getTickIntervalMs(current)).toBeLessThan(getTickIntervalMs(prev))
        expect(getTickIntervalMs(current)).toBeGreaterThan(0)
      }
    }
  })
})
