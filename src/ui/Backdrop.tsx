import { useEffect, useRef } from 'react'
import { TitleScene } from '../game/titleScene'

// A picture named `splash` in `src/assets` takes the place of the scene.
const [splash] = Object.values(import.meta.glob<string>('../assets/splash.{jpg,jpeg,png,webp,avif}', { eager: true, import: 'default', query: '?url' })) // biome-ignore format: a path

export const Backdrop = ({ dimmed }: { dimmed: boolean }) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!canvas.current) return
    const scene = new TitleScene(canvas.current)
    return () => scene.dispose()
  }, [])
  return <div className={`backdrop ${dimmed ? 'dimmed' : ''}`}>{splash ? <img src={splash} alt="" /> : <canvas ref={canvas} />}</div>
}
