import { type PointerEvent, type SyntheticEvent, useRef } from 'react'

const HOLD_MS = 420

// A finger held on a control, which then does not count as a tap.
export const useLongPress = (onHold: () => void) => {
  const timer = useRef(0)
  const held = useRef(false)
  const release = () => clearTimeout(timer.current)
  return {
    wasHeld: () => held.current,
    handlers: {
      onPointerDown: ({ pointerType }: PointerEvent) => {
        held.current = false
        if (pointerType === 'mouse') return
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
