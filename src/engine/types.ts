export interface Point {
  readonly x: number
  readonly y: number
}

export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT'

export type GameMode = 'classic' | 'wrap'

export type SpeedLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9

export type GameStatus = 'menu' | 'playing' | 'paused' | 'gameover' | 'won'

export interface BonusFood {
  readonly position: Point
  readonly remainingTicks: number
  readonly maxTicks: number
}

export interface GameConfig {
  readonly cols: number
  readonly rows: number
  readonly mode: GameMode
  readonly speedLevel: SpeedLevel
}

export interface GameState {
  readonly cols: number
  readonly rows: number
  readonly mode: GameMode
  readonly speedLevel: SpeedLevel
  readonly status: GameStatus
  readonly snake: readonly Point[]
  readonly direction: Direction
  readonly inputQueue: readonly Direction[]
  readonly food: Point | null
  readonly bonusFood: BonusFood | null
  readonly score: number
  readonly foodsEaten: number
}

export type RandomFn = () => number
