import { type PointerEvent, useEffect, useRef, useState } from 'react'
import type { Point } from '../shared/geometry/polygon'
import { draw, type Picture } from './draw'
import { snapped } from './edits'
import { elementAt, pick, pickWithin, pointsIn, type Selection, same } from './elements'
import { isDragged, type Tool } from './tools'
import { fitted, mapPoint, type View, zoomedAt } from './view'

interface Props extends Omit<Picture, 'view' | 'ghost'> {
  tool: Tool
  step: number
  onSelect: (selections: Selection[]) => void
  // `part` is the dragged point of the only element selected, absent when elements move whole.
  // `continuing` when it goes on with the same drag.
  onMove: (dx: number, dy: number, part: number | undefined, continuing: boolean) => void
  onDraw: (a: Point, b: Point) => void
  onPlace: (at: Point) => void
}

type Drag =
  | { kind: 'pan'; x: number; y: number }
  | { kind: 'draw'; a: Point; b: Point }
  | { kind: 'box'; a: Point; b: Point }
  | { kind: 'move'; from: Point; part?: number; dx: number; dy: number; begun?: boolean }

const HANDLE = 0.35

export const MapCanvas = ({ tool, step, onSelect, onMove, onDraw, onPlace, ...picture }: Props) => {
  const { json, level, selections } = picture
  const canvas = useRef<HTMLCanvasElement>(null)
  const [view, setView] = useState<View>({ zoom: 20, x: 20, y: 20 })
  const [drag, setDrag] = useState<Drag | null>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const element = canvas.current!
    const observer = new ResizeObserver(() => setSize({ width: element.clientWidth, height: element.clientHeight }))
    observer.observe(element)
    const wheel = (event: WheelEvent) => {
      event.preventDefault()
      const { left, top } = element.getBoundingClientRect()
      setView((current) => zoomedAt(current, Math.exp(-event.deltaY * 0.002), event.clientX - left, event.clientY - top))
    }
    element.addEventListener('wheel', wheel, { passive: false })
    return () => {
      observer.disconnect()
      element.removeEventListener('wheel', wheel)
    }
  }, [])

  useEffect(() => {
    if (size.width) setView(fitted(json, size))
  }, [json.id, size.width, size.height])

  useEffect(() => {
    const element = canvas.current!
    element.width = size.width * devicePixelRatio
    element.height = size.height * devicePixelRatio
  }, [size])

  useEffect(() => {
    const ghost = drag?.kind === 'draw' || drag?.kind === 'box' ? drag : null
    const box = drag?.kind === 'box' || ['room', 'floor', 'surface', 'extraction'].includes(tool)
    draw(canvas.current!, { ...picture, view, ghost: ghost && { a: ghost.a, b: ghost.b, box } })
  })

  const at = (event: PointerEvent): Point => {
    const { left, top } = canvas.current!.getBoundingClientRect()
    return mapPoint(view, event.clientX - left, event.clientY - top)
  }
  const partAt = (point: Point): number | undefined => {
    const [only] = selections
    if (!only || selections.length > 1) return undefined
    const element = elementAt(json, level, only)
    if (!element) return undefined
    const points = pointsIn(only.list, element)
    const part = points.findIndex(({ x, y }) => Math.hypot(x - point.x, y - point.y) < HANDLE)
    return part < 0 || points.length < 2 ? undefined : part
  }

  const down = (event: PointerEvent) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    const point = at(event)
    if (event.button === 1 || event.button === 2 || event.altKey) return setDrag({ kind: 'pan', x: event.clientX, y: event.clientY })
    if (tool !== 'select') {
      const start = snapped(point, step)
      return isDragged(tool) ? setDrag({ kind: 'draw', a: start, b: start }) : onPlace(start)
    }
    const part = partAt(point)
    if (part !== undefined) return setDrag({ kind: 'move', from: point, part, dx: 0, dy: 0 })
    const picked = pick(json, level, point)
    if (!picked) {
      if (!event.shiftKey) onSelect([])
      return setDrag({ kind: 'box', a: point, b: point })
    }
    const already = selections.some((each) => same(each, picked))
    if (event.shiftKey) return onSelect(already ? selections.filter((each) => !same(each, picked)) : [...selections, picked])
    if (!already) onSelect([picked])
    setDrag({ kind: 'move', from: point, dx: 0, dy: 0 })
  }

  const move = (event: PointerEvent) => {
    if (!drag) return
    if (drag.kind === 'pan') {
      setView((current) => ({ ...current, x: current.x + event.clientX - drag.x, y: current.y + event.clientY - drag.y }))
      return setDrag({ ...drag, x: event.clientX, y: event.clientY })
    }
    const point = at(event)
    if (drag.kind === 'draw') return setDrag({ ...drag, b: snapped(point, step) })
    if (drag.kind === 'box') return setDrag({ ...drag, b: point })
    const { x: dx, y: dy } = snapped({ x: point.x - drag.from.x, y: point.y - drag.from.y }, step)
    if (dx === drag.dx && dy === drag.dy) return
    onMove(dx - drag.dx, dy - drag.dy, drag.part, !!drag.begun)
    setDrag({ ...drag, dx, dy, begun: true })
  }

  const up = () => {
    if (drag?.kind === 'draw') onDraw(drag.a, drag.b)
    if (drag?.kind === 'box' && Math.hypot(drag.a.x - drag.b.x, drag.a.y - drag.b.y) > 0.5) {
      onSelect(pickWithin(json, level, drag.a, drag.b))
    }
    setDrag(null)
  }

  return (
    <canvas
      ref={canvas}
      className={`map ${tool}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onContextMenu={(event) => event.preventDefault()}
    />
  )
}
