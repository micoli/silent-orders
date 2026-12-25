import type { Point } from '../shared/geometry/polygon'

export interface View {
  // Pixels per cell.
  zoom: number
  x: number
  y: number
}

export interface Size {
  width: number
  height: number
}

const clamp = (zoom: number) => Math.min(90, Math.max(6, zoom))

// The point of the map under (px, py) stays where it is.
export const zoomedAt = (view: View, factor: number, px: number, py: number): View => {
  const zoom = clamp(view.zoom * factor)
  const ratio = zoom / view.zoom
  return { zoom, x: px - (px - view.x) * ratio, y: py - (py - view.y) * ratio }
}

export const fitted = (map: Size, area: Size, margin = 30): View => {
  const zoom = clamp(Math.min((area.width - margin * 2) / map.width, (area.height - margin * 2) / map.height))
  return { zoom, x: (area.width - map.width * zoom) / 2, y: (area.height - map.height * zoom) / 2 }
}

export const mapPoint = (view: View, px: number, py: number): Point => ({ x: (px - view.x) / view.zoom, y: (py - view.y) / view.zoom })
