import * as THREE from 'three'
import { insideAny, type Point } from '../shared/geometry/polygon'
import type { Mission } from '../shared/mission/compile'
import type { Spot } from '../shared/mission/schema'
import type { Specialist } from '../shared/world/world'
import { createFigure, type Figure } from './figure'
import { createCeilings, createLevelMesh, type LevelMesh } from './levelMesh'
import { VisibleArea } from './visibleArea'

const ELEVATION = (52 * Math.PI) / 180
const DISTANCE = 70
const SPAN = { min: 7, start: 14, max: 34 }

const ring = (radius: number, color: number) => {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(radius - 0.08, radius, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false }),
  )
  mesh.renderOrder = 2
  mesh.visible = false
  return mesh
}

export interface Scene {
  specialists: Specialist[]
  selected: number
  viewed: number
  sightShown: boolean
  time: number
}

export class Stage {
  readonly centre: Point = { x: 0, y: 0 }
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200)
  private readonly raycaster = new THREE.Raycaster()
  private readonly layers: LevelMesh[]
  private readonly figures: Figure[]
  private readonly selection = ring(0.42, 0x8fe08a)
  private readonly goal = ring(0.28, 0xf2eee2)
  private readonly sight: VisibleArea
  private readonly resizing: ResizeObserver
  private span = SPAN.start
  private yaw = Math.PI / 4
  private shownYaw = Math.PI / 4
  private shownViewed = -1
  private sightAge = Number.POSITIVE_INFINITY

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly mission: Mission,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    this.renderer.shadowMap.enabled = true
    this.scene.background = new THREE.Color(0x1a2320)
    this.scene.add(new THREE.HemisphereLight(0xdfeaf2, 0x4c5648, 1.8), ...this.sun())
    this.layers = [...mission.levels.map((level) => createLevelMesh(level, mission)), ...createCeilings(mission)]
    this.figures = mission.team.map(({ specialist }) => createFigure(specialist))
    this.sight = new VisibleArea(mission)
    this.scene.add(...this.layers.map(({ group }) => group), ...this.figures.map(({ group }) => group))
    this.scene.add(this.selection, this.goal, this.sight.mesh)
    this.resizing = new ResizeObserver(() => this.resize())
    this.resizing.observe(canvas)
    this.resize()
  }

  private sun(): THREE.Object3D[] {
    const { width, height } = this.mission
    const sun = new THREE.DirectionalLight(0xfff0d2, 2.2)
    const reach = Math.hypot(width, height) / 2 + 2
    sun.position.set(width / 2 - 12, 30, height / 2 + 8)
    sun.target.position.set(width / 2, 0, height / 2)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.bias = -0.0015
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, far: 90 })
    return [sun, sun.target]
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.canvas
    if (!clientWidth || !clientHeight) return
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    this.renderer.setSize(clientWidth, clientHeight, false)
  }

  get unitsPerPixel(): number {
    return this.span / Math.min(this.canvas.clientWidth, this.canvas.clientHeight)
  }

  pan(dx: number, dy: number): void {
    const right = -dx * this.unitsPerPixel
    const back = (-dy * this.unitsPerPixel) / Math.sin(ELEVATION)
    const [sin, cos] = [Math.sin(this.shownYaw), Math.cos(this.shownYaw)]
    this.centreOn({ x: this.centre.x + cos * right + sin * back, y: this.centre.y - sin * right + cos * back })
  }

  centreOn({ x, y }: Point): void {
    this.centre.x = THREE.MathUtils.clamp(x, 0, this.mission.width)
    this.centre.y = THREE.MathUtils.clamp(y, 0, this.mission.height)
  }

  zoom(factor: number): void {
    this.span = THREE.MathUtils.clamp(this.span * factor, SPAN.min, SPAN.max)
  }

  rotate(quarters: number): void {
    this.yaw += (quarters * Math.PI) / 2
  }

  // The highest floor under a point of the screen, among the levels up to the one in view.
  spotAt({ x: px, y: py }: Point, viewed: number): Spot | null {
    const { left, top, width, height } = this.canvas.getBoundingClientRect()
    this.raycaster.setFromCamera(new THREE.Vector2(((px - left) / width) * 2 - 1, 1 - ((py - top) / height) * 2), this.camera)
    const { origin, direction } = this.raycaster.ray
    for (const { index, base, floors } of this.mission.levels.slice(0, viewed + 1).reverse()) {
      const reach = (base - origin.y) / direction.y
      const point = { x: origin.x + direction.x * reach, y: origin.z + direction.z * reach }
      if (insideAny(floors, point)) return { level: index, ...point }
    }
    return null
  }

  toScreen({ x, y }: Point, z: number): Point {
    const at = new THREE.Vector3(x, z, y).project(this.camera)
    const { left, top, width, height } = this.canvas.getBoundingClientRect()
    return { x: left + ((at.x + 1) / 2) * width, y: top + ((1 - at.y) / 2) * height }
  }

  render({ specialists, selected, viewed, sightShown, time }: Scene, seconds: number): void {
    this.placeCamera(seconds)
    if (viewed !== this.shownViewed) for (const layer of this.layers) layer.view(viewed)
    const who = specialists[selected]!
    specialists.forEach((each, i) => {
      const { group, pose } = this.figures[i]!
      group.position.set(each.x, each.z, each.y)
      group.rotation.y = -each.facing
      pose(each, time)
    })
    this.selection.visible = true
    this.selection.position.set(who.x, who.z + 0.05, who.y)
    const goal = who.legs.at(-1)?.to
    this.goal.visible = !!goal
    if (goal) this.goal.position.set(goal.x, this.mission.levels[goal.level]!.base + 0.05, goal.y)

    this.sight.mesh.visible = sightShown
    this.sightAge += seconds
    if (sightShown && (this.sightAge > 0.15 || viewed !== this.shownViewed)) {
      this.sightAge = 0
      this.sight.update(who, viewed)
    }
    this.shownViewed = viewed
    this.renderer.render(this.scene, this.camera)
  }

  private placeCamera(seconds: number): void {
    this.shownYaw += (this.yaw - this.shownYaw) * Math.min(1, seconds * 9)
    const half = this.unitsPerPixel / 2
    const { clientWidth, clientHeight } = this.canvas
    Object.assign(this.camera, {
      left: -clientWidth * half,
      right: clientWidth * half,
      top: clientHeight * half,
      bottom: -clientHeight * half,
    })
    const back = Math.cos(ELEVATION) * DISTANCE
    this.camera.position.set(
      this.centre.x + Math.sin(this.shownYaw) * back,
      Math.sin(ELEVATION) * DISTANCE,
      this.centre.y + Math.cos(this.shownYaw) * back,
    )
    this.camera.lookAt(this.centre.x, 0, this.centre.y)
    this.camera.updateProjectionMatrix()
    this.camera.updateMatrixWorld()
  }

  dispose(): void {
    this.resizing.disconnect()
    this.scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return
      object.geometry.dispose()
      ;(object.material as THREE.Material).dispose()
    })
    this.renderer.dispose()
  }
}
