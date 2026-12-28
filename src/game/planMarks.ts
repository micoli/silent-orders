import * as THREE from 'three'
import { texts } from '../i18n/texts'
import { Label } from './labels'
import { PLAN_COLOURS } from './planColours'
import type { High, PlannedStep } from './planRoutes'

export interface ShownStep extends PlannedStep {
  // Whether it belongs to the selected specialist.
  mine: boolean
  chosen: boolean
  // Cannot work out, or did not.
  wrong: boolean
}

const SIZE = 64
const DASH = 0.32
const GAP = 0.2
const HALF_WIDTH = 0.055
const LIFT = 0.07
const FADED = 0.35
const WRONG = '#ff5a3c'
// How much higher a mark is than another one at the same place.
const STACKED = 0.95

const flat = (color: string, opacity: number) =>
  new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthTest: false, side: THREE.DoubleSide })

const dashesAlong = (route: High[]): THREE.BufferGeometry => {
  const corners: number[] = []
  let done = 0
  for (const [i, to] of route.slice(1).entries()) {
    const from = route[i]!
    const length = Math.hypot(to.x - from.x, to.y - from.y)
    if (length < 0.01) continue
    const aside = { x: (-(to.y - from.y) / length) * HALF_WIDTH, y: ((to.x - from.x) / length) * HALF_WIDTH }
    const corner = (along: number, side: number) => {
      const t = along / length
      return [
        from.x + (to.x - from.x) * t + aside.x * side,
        from.z + (to.z - from.z) * t + LIFT,
        from.y + (to.y - from.y) * t + aside.y * side,
      ]
    }
    for (let start = -(done % (DASH + GAP)); start < length; start += DASH + GAP) {
      const [a, b] = [Math.max(0, start), Math.min(length, start + DASH)]
      if (b <= a) continue
      corners.push(...corner(a, -1), ...corner(b, -1), ...corner(b, 1), ...corner(a, -1), ...corner(b, 1), ...corner(a, 1))
    }
    done += length
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(corners, 3))
}

const badge = (number: number, color: string, chosen: boolean): THREE.CanvasTexture => {
  const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE })
  const pen = canvas.getContext('2d')!
  pen.beginPath()
  pen.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 5, 0, Math.PI * 2)
  pen.fillStyle = chosen ? '#ffffff' : color
  pen.fill()
  pen.lineWidth = 6
  pen.strokeStyle = chosen ? color : '#0a1418'
  pen.stroke()
  pen.font = 'bold 36px system-ui, sans-serif'
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  pen.fillStyle = '#0a1418'
  pen.fillText(String(number), SIZE / 2, SIZE / 2 + 2)
  return Object.assign(new THREE.CanvasTexture(canvas), { colorSpace: THREE.SRGBColorSpace })
}

// How high above the ground the mark of each step is.
export const heightsOf = (steps: PlannedStep[]): number[] =>
  steps.map(({ at }, i) => {
    const below = steps.slice(0, i).filter((other) => Math.hypot(other.at.x - at.x, other.at.y - at.y, other.at.z - at.z) < 0.5)
    return at.z + 0.6 + below.length * STACKED
  })

// The steps of the plan on the map: a numbered mark for each, and the way there.
export class PlanMarks {
  readonly group = new THREE.Group()
  private drawn = ''
  private labels: Label[] = []

  update(steps: ShownStep[], unitsPerPixel: number): void {
    for (const label of this.labels) label.resize(unitsPerPixel)
    const heights = heightsOf(steps)
    const key = JSON.stringify(steps.map(({ step, number, at, route, ...look }) => [step.kind, number, at.x, at.y, at.z, route, look]))
    if (key === this.drawn) return
    this.drawn = key
    this.clear()
    steps.forEach(({ step, number, at, route, mine, chosen, wrong, air }, i) => {
      const color = wrong ? WRONG : PLAN_COLOURS[step.kind]
      const opacity = mine ? 1 : FADED
      if (route.length > 1) {
        const line = new THREE.Mesh(dashesAlong(route), flat(color, opacity))
        line.renderOrder = 2
        line.frustumCulled = false
        this.group.add(line)
      }
      const mark = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: badge(number, color, chosen), depthTest: false, transparent: true, opacity: mine ? 1 : 0.6 }),
      )
      mark.scale.setScalar(chosen ? 1.1 : 0.85)
      mark.position.set(at.x, heights[i]!, at.y)
      mark.renderOrder = 6
      this.group.add(mark)
      if (!air || !mine) return
      // Under the mark, whose number it goes with.
      const label = new Label({ x: 0.5, y: 1.5 })
      label.show(step.command.do === 'walk' && step.command.running ? texts.runCost(air.percent) : texts.airCost(air.percent), air.tone)
      label.resize(unitsPerPixel)
      label.sprite.position.copy(mark.position)
      this.labels.push(label)
      this.group.add(label.sprite)
    })
  }

  dispose(): void {
    this.clear()
  }

  private clear(): void {
    for (const label of this.labels) {
      this.group.remove(label.sprite)
      label.dispose()
    }
    this.labels = []
    for (const object of this.group.children) {
      const { material, geometry } = object as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
      material.map?.dispose()
      material.dispose()
      if (object instanceof THREE.Mesh) geometry.dispose()
    }
    this.group.clear()
  }
}
