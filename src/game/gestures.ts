import type { Point } from '../shared/geometry/polygon'

export interface Gestures {
  tap(at: Point, touch: boolean, double: boolean, adding: boolean): void
  hold(at: Point): void
  // Where the mouse is over the map, null once it is not.
  hover?(at: Point | null): void
  drag(dx: number, dy: number): void
  zoom(factor: number, at?: Point): void
  rotate(quarters: number): void
}

const SLOP = 10
const HOLD_MS = 420
const DOUBLE_MS = 320
const QUARTER_TRIGGER = (32 * Math.PI) / 180

export const listenGestures = (element: HTMLElement, on: Gestures): (() => void) => {
  const stop = new AbortController()
  const { signal } = stop
  const fingers = new Map<number, Point>()
  let origin: Point | null = null
  let dragging = false
  let spent = false
  let holdTimer = 0
  let lastTap = { at: -Infinity, x: 0, y: 0 }
  let twist = 0

  const pair = () => {
    const [a, b] = [...fingers.values()] as [Point, Point]
    return { gap: Math.hypot(b.x - a.x, b.y - a.y), angle: Math.atan2(b.y - a.y, b.x - a.x), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  }

  element.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button === 2) return
      element.setPointerCapture(event.pointerId)
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      clearTimeout(holdTimer)
      if (fingers.size > 1) {
        spent = true
        twist = 0
        return
      }
      origin = { x: event.clientX, y: event.clientY }
      dragging = false
      spent = false
      const at = origin
      holdTimer = window.setTimeout(() => {
        spent = true
        on.hold(at)
      }, HOLD_MS)
    },
    { signal },
  )

  element.addEventListener(
    'pointermove',
    (event) => {
      const finger = fingers.get(event.pointerId)
      if (event.pointerType === 'mouse') on.hover?.(finger && dragging ? null : { x: event.clientX, y: event.clientY })
      if (!finger) return
      if (fingers.size === 2) {
        const before = pair()
        fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
        const after = pair()
        if (after.gap > 0 && before.gap > 0) on.zoom(before.gap / after.gap)
        on.drag(after.x - before.x, after.y - before.y)
        const turn = after.angle - before.angle
        twist += Math.atan2(Math.sin(turn), Math.cos(turn))
        if (Math.abs(twist) < QUARTER_TRIGGER) return
        on.rotate(Math.sign(twist))
        twist = -Math.sign(twist) * QUARTER_TRIGGER
        return
      }
      const moved = { x: event.clientX - finger.x, y: event.clientY - finger.y }
      if (!dragging && !spent && origin && Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > SLOP) {
        dragging = true
        clearTimeout(holdTimer)
      }
      if (!dragging) return
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      on.drag(moved.x, moved.y)
    },
    { signal },
  )

  const lift = (event: PointerEvent) => {
    if (!fingers.delete(event.pointerId)) return
    clearTimeout(holdTimer)
    if (fingers.size || dragging || spent || event.type === 'pointercancel') return
    const now = performance.now()
    const at = { x: event.clientX, y: event.clientY }
    const double = now - lastTap.at < DOUBLE_MS && Math.hypot(at.x - lastTap.x, at.y - lastTap.y) < 40
    lastTap = { at: double ? -Infinity : now, ...at }
    on.tap(at, event.pointerType !== 'mouse', double, event.shiftKey)
  }
  element.addEventListener('pointerup', lift, { signal })
  element.addEventListener('pointercancel', lift, { signal })
  element.addEventListener('pointerleave', () => on.hover?.(null), { signal })

  element.addEventListener(
    'contextmenu',
    (event) => {
      event.preventDefault()
      if ((event as PointerEvent).pointerType !== 'touch') on.hold({ x: event.clientX, y: event.clientY })
    },
    { signal },
  )
  element.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault()
      on.zoom(Math.exp(Math.max(-60, Math.min(60, event.deltaY)) * 0.004), { x: event.clientX, y: event.clientY })
    },
    { passive: false, signal },
  )

  return () => {
    clearTimeout(holdTimer)
    stop.abort()
  }
}
