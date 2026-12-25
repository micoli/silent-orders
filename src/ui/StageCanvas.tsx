import { useEffect, useRef } from 'react'
import type { Play } from '../game/play'

export const StageCanvas = ({ play }: { play: Play }) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => play.attach(canvas.current!), [play])
  return <canvas ref={canvas} className="stage" />
}
