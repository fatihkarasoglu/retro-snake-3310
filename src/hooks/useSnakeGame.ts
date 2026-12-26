import { useCallback, useEffect, useRef, useState } from 'react'
import {
  SPEED_LEVELS,
  createInitialState,
  enqueueDirection,
  getTickIntervalMs,
  loadAllHighScores,
  pauseGame,
  restartGame,
  resumeGame,
  returnToMenu,
  saveHighScore,
  setMode,
  setSpeedLevel,
  startGame,
  stepGame,
  togglePause,
  type Direction,
  type GameMode,
  type GameState,
  type SpeedLevel,
} from '../engine'

export type MenuFocus = 'mode' | 'speed' | 'start'

const MENU_FOCUS_ORDER: readonly MenuFocus[] = ['mode', 'speed', 'start']
const MAX_FRAME_DELTA_MS = 250
const MAX_STEPS_PER_FRAME = 3

export interface SnakeGameController {
  readonly state: GameState
  readonly highScores: Readonly<Record<GameMode, number>>
  readonly activeHighScore: number
  readonly isNewBest: boolean
  readonly menuFocus: MenuFocus
  readonly start: () => void
  readonly restart: () => void
  readonly pause: () => void
  readonly resume: () => void
  readonly togglePauseState: () => void
  readonly openMenu: () => void
  readonly selectMode: (mode: GameMode) => void
  readonly selectSpeed: (level: SpeedLevel) => void
  readonly stepSpeed: (delta: -1 | 1) => void
  readonly handleDirection: (direction: Direction) => void
  readonly handleNaviAction: () => void
  readonly setMenuFocus: (focus: MenuFocus) => void
}

export function useSnakeGame(): SnakeGameController {
  const [state, setState] = useState<GameState>(() => createInitialState())
  const [highScores, setHighScores] = useState<Record<GameMode, number>>(() => loadAllHighScores())
  const [isNewBest, setIsNewBest] = useState(false)
  const [menuFocus, setMenuFocus] = useState<MenuFocus>('start')

  const stateRef = useRef<GameState>(state)
  const highScoresRef = useRef<Record<GameMode, number>>(highScores)
  const runStartBestRef = useRef<number>(highScores[state.mode])

  useEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    highScoresRef.current = highScores
  }, [highScores])

  const commitState = useCallback((next: GameState) => {
    stateRef.current = next
    setState(next)
  }, [])

  const recordScoreIfBest = useCallback((mode: GameMode, score: number) => {
    if (score > runStartBestRef.current && score > highScoresRef.current[mode]) {
      const saved = saveHighScore(mode, score)
      const nextScores: Record<GameMode, number> = {
        ...highScoresRef.current,
        [mode]: saved,
      }
      highScoresRef.current = nextScores
      setHighScores(nextScores)
      setIsNewBest(true)
    }
  }, [])

  const start = useCallback(() => {
    const current = stateRef.current
    runStartBestRef.current = highScoresRef.current[current.mode]
    setIsNewBest(false)
    commitState(startGame(current))
  }, [commitState])

  const restart = useCallback(() => {
    const current = stateRef.current
    runStartBestRef.current = highScoresRef.current[current.mode]
    setIsNewBest(false)
    commitState(restartGame(current))
  }, [commitState])

  const pause = useCallback(() => {
    const current = stateRef.current
    const next = pauseGame(current)
    if (next !== current) {
      commitState(next)
    }
  }, [commitState])

  const resume = useCallback(() => {
    const current = stateRef.current
    const next = resumeGame(current)
    if (next !== current) {
      commitState(next)
    }
  }, [commitState])

  const togglePauseState = useCallback(() => {
    const current = stateRef.current
    const next = togglePause(current)
    if (next !== current) {
      commitState(next)
    }
  }, [commitState])

  const openMenu = useCallback(() => {
    setIsNewBest(false)
    setMenuFocus('start')
    commitState(returnToMenu(stateRef.current))
  }, [commitState])

  const selectMode = useCallback(
    (mode: GameMode) => {
      const current = stateRef.current
      const next = setMode(current, mode)
      if (next !== current) {
        commitState(next)
      }
    },
    [commitState],
  )

  const selectSpeed = useCallback(
    (level: SpeedLevel) => {
      const current = stateRef.current
      const next = setSpeedLevel(current, level)
      if (next !== current) {
        commitState(next)
      }
    },
    [commitState],
  )

  const stepSpeed = useCallback(
    (delta: -1 | 1) => {
      const current = stateRef.current
      const currentIndex = SPEED_LEVELS.indexOf(current.speedLevel)
      const nextIndex = Math.min(Math.max(currentIndex + delta, 0), SPEED_LEVELS.length - 1)
      const nextLevel = SPEED_LEVELS[nextIndex]
      if (nextLevel !== undefined && nextLevel !== current.speedLevel) {
        commitState(setSpeedLevel(current, nextLevel))
      }
    },
    [commitState],
  )

  const handleDirection = useCallback(
    (direction: Direction) => {
      const current = stateRef.current

      if (current.status === 'playing') {
        const next = enqueueDirection(current, direction)
        if (next !== current) {
          commitState(next)
        }
        return
      }

      if (current.status === 'menu') {
        if (direction === 'UP' || direction === 'DOWN') {
          setMenuFocus((prev) => {
            const index = MENU_FOCUS_ORDER.indexOf(prev)
            const offset = direction === 'UP' ? -1 : 1
            const nextIndex = (index + offset + MENU_FOCUS_ORDER.length) % MENU_FOCUS_ORDER.length
            return MENU_FOCUS_ORDER[nextIndex] ?? 'start'
          })
          return
        }

        if (menuFocus === 'mode') {
          selectMode(current.mode === 'classic' ? 'wrap' : 'classic')
          return
        }

        if (menuFocus === 'speed') {
          stepSpeed(direction === 'LEFT' ? -1 : 1)
        }
      }
    },
    [commitState, menuFocus, selectMode, stepSpeed],
  )

  const handleNaviAction = useCallback(() => {
    const status = stateRef.current.status
    if (status === 'menu') {
      start()
      return
    }
    if (status === 'playing' || status === 'paused') {
      togglePauseState()
      return
    }
    restart()
  }, [restart, start, togglePauseState])

  useEffect(() => {
    if (state.status !== 'playing') {
      return
    }

    let animationFrameId = 0
    let lastTimestamp = performance.now()
    let accumulator = 0

    const loop = (timestamp: number) => {
      const delta = Math.min(Math.max(timestamp - lastTimestamp, 0), MAX_FRAME_DELTA_MS)
      lastTimestamp = timestamp
      accumulator += delta

      let current = stateRef.current
      let steps = 0
      let changed = false

      while (current.status === 'playing' && steps < MAX_STEPS_PER_FRAME) {
        const tickMs = getTickIntervalMs(current.speedLevel)
        if (accumulator < tickMs) {
          break
        }
        accumulator -= tickMs
        current = stepGame(current)
        changed = true
        steps += 1
      }

      if (changed) {
        stateRef.current = current
        setState(current)
        recordScoreIfBest(current.mode, current.score)
      }

      if (stateRef.current.status === 'playing') {
        animationFrameId = window.requestAnimationFrame(loop)
      }
    }

    animationFrameId = window.requestAnimationFrame(loop)

    return () => {
      window.cancelAnimationFrame(animationFrameId)
    }
  }, [recordScoreIfBest, state.status])

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && stateRef.current.status === 'playing') {
        const paused = pauseGame(stateRef.current)
        if (paused !== stateRef.current) {
          commitState(paused)
        }
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [commitState])

  return {
    state,
    highScores,
    activeHighScore: highScores[state.mode],
    isNewBest,
    menuFocus,
    start,
    restart,
    pause,
    resume,
    togglePauseState,
    openMenu,
    selectMode,
    selectSpeed,
    stepSpeed,
    handleDirection,
    handleNaviAction,
    setMenuFocus,
  }
}
