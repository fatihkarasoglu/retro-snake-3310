export {
  BONUS_DURATION_TICKS,
  BONUS_TRIGGER_INTERVAL,
  DEFAULT_MODE,
  DEFAULT_SPEED_LEVEL,
  DIRECTION_DELTAS,
  GRID_COLS,
  GRID_ROWS,
  INITIAL_SNAKE_LENGTH,
  MAX_INPUT_QUEUE,
  SPEED_LEVELS,
  SPEED_TICK_MS,
  getBonusPoints,
  getFoodPoints,
  getTickIntervalMs,
} from './constants'

export {
  createInitialState,
  enqueueDirection,
  pauseGame,
  restartGame,
  resumeGame,
  returnToMenu,
  setMode,
  setSpeedLevel,
  startGame,
  stepGame,
  togglePause,
} from './gameEngine'

export { getNextPoint, isOppositeDirection, isOutOfBounds, pointsEqual, spawnFreeCell } from './grid'

export {
  getHighScoreStorageKey,
  loadAllHighScores,
  loadHighScore,
  saveHighScore,
  type StorageLike,
} from './storage'

export type {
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
