import type { PointerEvent, ReactNode } from 'react'
import { useStored } from './useStored'

interface Props {
  id: 'maps' | 'tools' | 'edit'
  side: 'left' | 'right'
  title: string
  initialWidth: number
  children: ReactNode
}

const MIN_WIDTH = 160
const MAX_WIDTH = 600

export const SidePanel = ({ id, side, title, initialWidth, children }: Props) => {
  const [width, setWidth] = useStored(`editor.${id}.width`, initialWidth)
  const [closed, setClosed] = useStored(`editor.${id}.closed`, false)

  const resize = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    const { left, right } = event.currentTarget.parentElement!.getBoundingClientRect()
    const dragged = side === 'left' ? event.clientX - left : right - event.clientX
    setWidth(Math.round(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, dragged))))
  }

  const [shut, opened] = side === 'left' ? ['◂', '▸'] : ['▸', '◂']

  if (closed) {
    return (
      <aside className={`panel ${side} ${id} closed`}>
        <button title={`Show ${title}`} onClick={() => setClosed(false)}>
          {opened} {title}
        </button>
      </aside>
    )
  }
  return (
    <aside className={`panel ${side} ${id}`} style={{ width }}>
      <div className="resizer" onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)} onPointerMove={resize} />
      <header>
        <strong>{title}</strong>
        <button title={`Hide ${title}`} onClick={() => setClosed(true)}>
          {shut}
        </button>
      </header>
      <div className="body">{children}</div>
    </aside>
  )
}
