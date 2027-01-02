import { type PointerEvent, type SyntheticEvent, useRef } from 'react'

const HOLD_MS = 420

// A press held on a control, which then does not count as a tap. A held mouse button only counts where asked.
export const useLongPress = (onHold: () => void, withMouse = false) => {
  const timer = useRef(0)
  const held = useRef(false)
  const release = () => clearTimeout(timer.current)
  return {
    wasHeld: () => held.current,
    handlers: {
      onPointerDown: ({ pointerType, button }: PointerEvent) => {
        held.current = false
        if (pointerType === 'mouse' && (!withMouse || button !== 0)) return
        timer.current = window.setTimeout(() => {
          held.current = true
          onHold()
        }, HOLD_MS)
      },
      onPointerUp: release,
      onPointerLeave: release,
      onPointerCancel: release,
      onContextMenu: (event: SyntheticEvent) => event.preventDefault(),
    },
  }
}
