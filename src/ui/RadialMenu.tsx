import { type CSSProperties, useEffect, useRef } from 'react'
import type { Point } from '../shared/geometry/polygon'
import { Icon } from './Icon'
import type { IconName } from './iconPaths'
import { middleOf, SIZE, sectorOf } from './sectors'

interface Choice {
  icon: IconName
  label: string
  tone?: 'grave'
  onUse: () => void
}

interface Props {
  // Clockwise from the top.
  choices: Choice[]
  // Where the middle is on screen, null once it is out of sight.
  anchor: () => Point | null
  // Slides what is under the menu, which opens too close to an edge to go around its middle.
  slide: (dx: number, dy: number) => void
}

const MARGIN = SIZE / 2 + 6
const within = (value: number, size: number) => Math.max(MARGIN, Math.min(size - MARGIN, value))

export const RadialMenu = ({ choices, anchor, slide }: Props) => {
  const menu = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let request = 0
    const opened = anchor()
    if (opened) slide(within(opened.x, innerWidth) - opened.x, within(opened.y, innerHeight) - opened.y)
    const follow = () => {
      request = requestAnimationFrame(follow)
      const at = anchor()
      if (!at || !menu.current) return
      menu.current.style.translate = `${within(at.x, innerWidth)}px ${within(at.y, innerHeight)}px`
      menu.current.style.visibility = 'visible'
    }
    follow()
    return () => cancelAnimationFrame(request)
  }, [anchor, slide])
  return (
    <div className="radial" ref={menu}>
      {choices.map(({ icon, label, tone = '', onUse }, index) => {
        const { x, y } = middleOf(index, choices.length)
        const style = { clipPath: `path('${sectorOf(index, choices.length)}')`, '--x': `${x}px`, '--y': `${y}px` } as CSSProperties
        return (
          <button key={icon} className={tone} style={style} onClick={onUse}>
            <span>
              <Icon name={icon} />
              {label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
