import { useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import type { Direction } from '../engine'

const KEY_DIRECTION_MAP: Readonly<Record<string, Direction>> = {
  ArrowUp: 'UP',
  KeyW: 'UP',
  Digit2: 'UP',
  Numpad2: 'UP',
  ArrowDown: 'DOWN',
  KeyS: 'DOWN',
  Digit8: 'DOWN',
  Numpad8: 'DOWN',
  ArrowLeft: 'LEFT',
  KeyA: 'LEFT',
  Digit4: 'LEFT',
  Numpad4: 'LEFT',
  ArrowRight: 'RIGHT',
  KeyD: 'RIGHT',
  Digit6: 'RIGHT',
  Numpad6: 'RIGHT',
}

const PREVENT_DEFAULT_CODES = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'])
const SWIPE_THRESHOLD_PX = 22

export interface KeyboardControlOptions {
  readonly onDirection: (direction: Direction) => void
  readonly onNavi: () => void
  readonly onMenu: () => void
  readonly onRestart: () => void
}

export function useKeyboardControls({
  onDirection,
  onNavi,
  onMenu,
  onRestart,
}: KeyboardControlOptions): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return
      }

      if (PREVENT_DEFAULT_CODES.has(event.code)) {
        event.preventDefault()
      }

      const direction = KEY_DIRECTION_MAP[event.code]
      if (direction !== undefined) {
        onDirection(direction)
        return
      }

      if (event.code === 'Space' || event.code === 'Digit5' || event.code === 'Numpad5') {
        onNavi()
        return
      }

      if (event.code === 'Enter') {
        if (document.activeElement instanceof HTMLButtonElement) {
          return
        }
        event.preventDefault()
        onNavi()
        return
      }

      if (event.code === 'Escape') {
        event.preventDefault()
        onMenu()
        return
      }

      if (event.code === 'KeyR') {
        event.preventDefault()
        onRestart()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [onDirection, onMenu, onNavi, onRestart])
}

export interface SwipeHandlers {
  readonly onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void
  readonly onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void
  readonly onPointerUp: (event: ReactPointerEvent<HTMLElement>) => void
  readonly onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => void
}

interface SwipeAnchor {
  readonly pointerId: number
  readonly x: number
  readonly y: number
}

export function useSwipeControls(onDirection: (direction: Direction) => void): SwipeHandlers {
  const anchorRef = useRef<SwipeAnchor | null>(null)

  const onPointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (event.target instanceof Element && event.target.closest('button')) {
      return
    }

    anchorRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    }
  }, [])

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const anchor = anchorRef.current
      if (!anchor || anchor.pointerId !== event.pointerId) {
        return
      }

      const dx = event.clientX - anchor.x
      const dy = event.clientY - anchor.y
      const absX = Math.abs(dx)
      const absY = Math.abs(dy)

      if (Math.max(absX, absY) < SWIPE_THRESHOLD_PX) {
        return
      }

      const direction: Direction =
        absX >= absY ? (dx > 0 ? 'RIGHT' : 'LEFT') : dy > 0 ? 'DOWN' : 'UP'

      onDirection(direction)
      anchorRef.current = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
      }
    },
    [onDirection],
  )

  const clearAnchor = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (anchorRef.current && anchorRef.current.pointerId === event.pointerId) {
      anchorRef.current = null
    }
  }, [])

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: clearAnchor,
    onPointerCancel: clearAnchor,
  }
}
