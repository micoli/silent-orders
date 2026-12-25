import { useEffect, useRef } from 'react'
import { listenGestures } from '../game/gestures'
import { Stage } from '../game/stage'
import type { Mission } from '../shared/mission/compile'
import { World } from '../shared/world/world'

export const Preview3D = ({ mission, viewed }: { mission: Mission; viewed: number }) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const level = useRef(viewed)
  level.current = viewed

  useEffect(() => {
    const stage = new Stage(canvas.current!, mission)
    const world = new World(mission)
    const sightings = new Map(world.guards.map((guard) => [guard.id, { ...guard, visible: true }]))
    stage.centreOn({ x: mission.width / 2, y: mission.height / 2 })
    stage.zoom(3)
    const release = listenGestures(canvas.current!, {
      tap: () => {},
      hold: () => {},
      drag: (dx, dy) => stage.pan(dx, dy),
      zoom: (factor) => stage.zoom(factor),
      rotate: (quarters) => stage.rotate(quarters),
    })
    const { specialists, guards } = world
    const scene = { specialists, guards, sightings, coned: [], targets: [], shots: [], noises: [], selected: 0, sightShown: false, time: 0 }
    let request = 0
    const render = () => {
      stage.render({ ...scene, viewed: level.current }, 1 / 60)
      request = requestAnimationFrame(render)
    }
    render()
    return () => {
      cancelAnimationFrame(request)
      release()
      stage.dispose()
    }
  }, [mission])

  return <canvas ref={canvas} className="map" />
}
