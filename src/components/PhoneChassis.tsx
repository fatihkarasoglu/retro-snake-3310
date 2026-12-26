import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import type { Direction, GameStatus } from '../engine'

export interface PhoneChassisProps {
  readonly status: GameStatus
  readonly screen: ReactNode
  readonly onDirection: (direction: Direction) => void
  readonly onNavi: () => void
  readonly onMenu: () => void
  readonly onRestart: () => void
}

function getNaviLabel(status: GameStatus): string {
  if (status === 'menu') {
    return 'START'
  }
  if (status === 'playing') {
    return 'PAUSE'
  }
  if (status === 'paused') {
    return 'RESUME'
  }
  return 'OK'
}

export function PhoneChassis({
  status,
  screen,
  onDirection,
  onNavi,
  onMenu,
  onRestart,
}: PhoneChassisProps) {
  const handleDirectionPointerDown =
    (direction: Direction) => (event: PointerEvent<HTMLButtonElement>) => {
      event.preventDefault()
      onDirection(direction)
    }

  const handleDirectionKeyDown =
    (direction: Direction) => (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        onDirection(direction)
      }
    }

  const handleImmediateActionPointerDown =
    (action: () => void) => (event: PointerEvent<HTMLButtonElement>) => {
      event.preventDefault()
      action()
    }

  const handleImmediateActionKeyDown =
    (action: () => void) => (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        action()
      }
    }

  return (
    <section className="phone-chassis" aria-label="3310 handheld console">
      <div className="phone-top">
        <div className="earpiece-dots" aria-hidden="true">
          <span className="earpiece-dot" />
          <span className="earpiece-dot" />
          <span className="earpiece-dot" />
          <span className="earpiece-dot" />
          <span className="earpiece-dot" />
        </div>
        <div className="phone-brand">3310</div>
      </div>

      <div className="screen-bezel">{screen}</div>

      <div className="control-strip">
        <button
          type="button"
          className="soft-key soft-key-left"
          aria-label="Menu"
          onPointerDown={handleImmediateActionPointerDown(onMenu)}
          onKeyDown={handleImmediateActionKeyDown(onMenu)}
        >
          <span className="soft-key-main">MENU</span>
          <span className="soft-key-sub">C</span>
        </button>

        <button
          type="button"
          className="navi-key"
          aria-label={getNaviLabel(status)}
          onPointerDown={handleImmediateActionPointerDown(onNavi)}
          onKeyDown={handleImmediateActionKeyDown(onNavi)}
        >
          <span className="navi-key-bar" aria-hidden="true" />
          <span className="navi-key-label">{getNaviLabel(status)}</span>
        </button>

        <button
          type="button"
          className="soft-key soft-key-right"
          aria-label="Restart"
          onPointerDown={handleImmediateActionPointerDown(onRestart)}
          onKeyDown={handleImmediateActionKeyDown(onRestart)}
        >
          <span className="soft-key-main">RESTART</span>
          <span className="soft-key-sub">R</span>
        </button>
      </div>

      <div className="keypad" role="group" aria-label="Directional keypad">
        <div className="key-cap key-cap-ambient" aria-hidden="true">
          <span className="key-digit">1</span>
        </div>

        <button
          type="button"
          className="key-cap key-cap-dir"
          aria-label="Move up"
          onPointerDown={handleDirectionPointerDown('UP')}
          onKeyDown={handleDirectionKeyDown('UP')}
        >
          <span className="key-digit">2</span>
          <span className="key-arrow" aria-hidden="true">
            ▲
          </span>
        </button>

        <div className="key-cap key-cap-ambient" aria-hidden="true">
          <span className="key-digit">3</span>
        </div>

        <button
          type="button"
          className="key-cap key-cap-dir"
          aria-label="Move left"
          onPointerDown={handleDirectionPointerDown('LEFT')}
          onKeyDown={handleDirectionKeyDown('LEFT')}
        >
          <span className="key-digit">4</span>
          <span className="key-arrow" aria-hidden="true">
            ◄
          </span>
        </button>

        <button
          type="button"
          className="key-cap key-cap-center"
          aria-label="Confirm or pause"
          onPointerDown={handleImmediateActionPointerDown(onNavi)}
          onKeyDown={handleImmediateActionKeyDown(onNavi)}
        >
          <span className="key-digit">5</span>
          <span className="key-arrow" aria-hidden="true">
            ●
          </span>
        </button>

        <button
          type="button"
          className="key-cap key-cap-dir"
          aria-label="Move right"
          onPointerDown={handleDirectionPointerDown('RIGHT')}
          onKeyDown={handleDirectionKeyDown('RIGHT')}
        >
          <span className="key-digit">6</span>
          <span className="key-arrow" aria-hidden="true">
            ►
          </span>
        </button>

        <div className="key-cap key-cap-ambient" aria-hidden="true">
          <span className="key-digit">7</span>
        </div>

        <button
          type="button"
          className="key-cap key-cap-dir"
          aria-label="Move down"
          onPointerDown={handleDirectionPointerDown('DOWN')}
          onKeyDown={handleDirectionKeyDown('DOWN')}
        >
          <span className="key-digit">8</span>
          <span className="key-arrow" aria-hidden="true">
            ▼
          </span>
        </button>

        <div className="key-cap key-cap-ambient" aria-hidden="true">
          <span className="key-digit">9</span>
        </div>
      </div>

      <div className="phone-mic" aria-hidden="true" />
    </section>
  )
}
