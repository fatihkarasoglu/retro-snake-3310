import { useEffect, useRef } from 'react'
import { getLogicalDimensions, renderLcdBoard } from '../canvas/lcdRenderer'
import { SPEED_LEVELS, type GameMode, type GameState, type SpeedLevel } from '../engine'
import type { SwipeHandlers } from '../hooks/useInputControls'
import type { MenuFocus } from '../hooks/useSnakeGame'

export interface LcdScreenProps {
  readonly state: GameState
  readonly activeHighScore: number
  readonly isNewBest: boolean
  readonly menuFocus: MenuFocus
  readonly swipeHandlers: SwipeHandlers
  readonly onStart: () => void
  readonly onResume: () => void
  readonly onRestart: () => void
  readonly onOpenMenu: () => void
  readonly onSelectMode: (mode: GameMode) => void
  readonly onSelectSpeed: (level: SpeedLevel) => void
  readonly onStepSpeed: (delta: -1 | 1) => void
  readonly onFocusMenu: (focus: MenuFocus) => void
}

function formatScore(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(4, '0')
}

export function LcdScreen({
  state,
  activeHighScore,
  isNewBest,
  menuFocus,
  swipeHandlers,
  onStart,
  onResume,
  onRestart,
  onOpenMenu,
  onSelectMode,
  onSelectSpeed,
  onStepSpeed,
  onFocusMenu,
}: LcdScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const logical = getLogicalDimensions(state.cols, state.rows)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      return
    }

    const draw = () => {
      const dpr = Math.max(1, window.devicePixelRatio || 1)
      const targetWidth = Math.round(logical.width * dpr)
      const targetHeight = Math.round(logical.height * dpr)

      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth
        canvas.height = targetHeight
      }

      const ctx = canvas.getContext('2d')
      if (!ctx) {
        return
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      renderLcdBoard(ctx, state)
    }

    draw()
    window.addEventListener('resize', draw)
    return () => {
      window.removeEventListener('resize', draw)
    }
  }, [logical.height, logical.width, state])

  const bonusPercent =
    state.bonusFood !== null
      ? Math.max(0, Math.min(100, (state.bonusFood.remainingTicks / state.bonusFood.maxTicks) * 100))
      : 0

  return (
    <div
      className="lcd-glass"
      onPointerDown={swipeHandlers.onPointerDown}
      onPointerMove={swipeHandlers.onPointerMove}
      onPointerUp={swipeHandlers.onPointerUp}
      onPointerCancel={swipeHandlers.onPointerCancel}
    >
      <div className="lcd-hud" aria-live="polite">
        <div className="lcd-hud-group">
          <span className="lcd-score">{formatScore(state.score)}</span>
          <span className="lcd-tag">{state.mode === 'classic' ? 'I' : 'II'}</span>
          <span className="lcd-tag">L{state.speedLevel}</span>
        </div>

        {state.bonusFood !== null && (
          <div className="lcd-bonus-meter" aria-label="Bonus timer">
            <span className="lcd-bonus-bar">
              <span className="lcd-bonus-fill" style={{ width: `${bonusPercent}%` }} />
            </span>
            <span className="lcd-bonus-count">{state.bonusFood.remainingTicks}</span>
          </div>
        )}

        <span className="lcd-high">HI {formatScore(activeHighScore)}</span>
      </div>

      <div className="lcd-stage">
        <canvas
          ref={canvasRef}
          className="lcd-canvas"
          style={{ aspectRatio: `${logical.width} / ${logical.height}` }}
          aria-label="Snake game LCD screen"
        />

        {state.status === 'menu' && (
          <div className="lcd-overlay" role="region" aria-label="Game menu">
            <div className="lcd-card lcd-menu-card">
              <div className="lcd-title">SNAKE</div>

              <div
                className={`lcd-menu-row ${menuFocus === 'mode' ? 'is-focused' : ''}`}
                onMouseEnter={() => onFocusMenu('mode')}
              >
                <span className="lcd-menu-label">
                  {menuFocus === 'mode' ? '▸' : ' '}MODE
                </span>
                <div className="lcd-segmented">
                  <button
                    type="button"
                    className={`lcd-chip ${state.mode === 'classic' ? 'is-active' : ''}`}
                    onClick={() => {
                      onFocusMenu('mode')
                      onSelectMode('classic')
                    }}
                  >
                    CLASSIC
                  </button>
                  <button
                    type="button"
                    className={`lcd-chip ${state.mode === 'wrap' ? 'is-active' : ''}`}
                    onClick={() => {
                      onFocusMenu('mode')
                      onSelectMode('wrap')
                    }}
                  >
                    WRAP
                  </button>
                </div>
              </div>

              <div
                className={`lcd-menu-row ${menuFocus === 'speed' ? 'is-focused' : ''}`}
                onMouseEnter={() => onFocusMenu('speed')}
              >
                <span className="lcd-menu-label">
                  {menuFocus === 'speed' ? '▸' : ' '}SPD {state.speedLevel}
                </span>
                <div className="lcd-speed-picker">
                  <button
                    type="button"
                    className="lcd-step-btn"
                    aria-label="Decrease speed"
                    onClick={() => {
                      onFocusMenu('speed')
                      onStepSpeed(-1)
                    }}
                  >
                    -
                  </button>
                  <div className="lcd-speed-bars" aria-hidden="true">
                    {SPEED_LEVELS.map((level) => (
                      <button
                        key={level}
                        type="button"
                        tabIndex={-1}
                        className={`lcd-speed-pip ${level <= state.speedLevel ? 'is-filled' : ''}`}
                        onClick={() => {
                          onFocusMenu('speed')
                          onSelectSpeed(level)
                        }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    className="lcd-step-btn"
                    aria-label="Increase speed"
                    onClick={() => {
                      onFocusMenu('speed')
                      onStepSpeed(1)
                    }}
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="lcd-menu-best">
                BEST {formatScore(activeHighScore)}
              </div>

              <button
                type="button"
                className={`lcd-btn lcd-btn-primary ${menuFocus === 'start' ? 'is-focused' : ''}`}
                onMouseEnter={() => onFocusMenu('start')}
                onClick={onStart}
              >
                {menuFocus === 'start' ? '▸ START' : 'START'}
              </button>
            </div>
          </div>
        )}

        {state.status === 'paused' && (
          <div className="lcd-overlay" role="region" aria-label="Game paused">
            <div className="lcd-card">
              <div className="lcd-title">PAUSED</div>
              <div className="lcd-card-actions">
                <button type="button" className="lcd-btn lcd-btn-primary" onClick={onResume}>
                  RESUME
                </button>
                <button type="button" className="lcd-btn" onClick={onOpenMenu}>
                  MENU
                </button>
              </div>
            </div>
          </div>
        )}

        {(state.status === 'gameover' || state.status === 'won') && (
          <div className="lcd-overlay" role="region" aria-label="Game result">
            <div className="lcd-card">
              <div className="lcd-title">
                {state.status === 'won' ? 'YOU WIN!' : 'GAME OVER'}
              </div>
              {isNewBest && <div className="lcd-new-best">NEW BEST</div>}
              <div className="lcd-result-score">
                SCORE {formatScore(state.score)}
              </div>
              <div className="lcd-card-actions">
                <button type="button" className="lcd-btn lcd-btn-primary" onClick={onRestart}>
                  PLAY AGAIN
                </button>
                <button type="button" className="lcd-btn" onClick={onOpenMenu}>
                  MENU
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
