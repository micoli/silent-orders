import * as THREE from 'three'
import type { GuardKind, MissionJson, SpecialistKind } from '../shared/mission/schema'
import type { Body } from '../shared/world/body'
import { inEra } from './eras'
import { Figure } from './figure'
import { loadModel, meshesOf } from './models'
import type { Stance } from './pose'
import { surfaceMaterial } from './surfaces'

const ERA: MissionJson['era'] = 'cold-war'
const NIGHT = 0x10232c
const BEAM = { length: 26, radius: 3.2, sweep: 0.55, pace: 0.32 }
const TOWER: [number, number] = [9, -13]
const PATROL = { from: -7, to: 5, y: -7, speed: 1.3, rest: 2.5 }

const PROPS: [model: string, x: number, y: number, degrees: number][] = [
  ['hut', 4.5, -10, 0],
  ['truck', -4.5, -10.5, 70],
  ['antenna', -9, -14, 0],
  ['crate-stack', 6.8, -5.6, 20],
  ['fuel-drums', 0.8, -9.5, 0],
  ['sandbags', 2.2, 1.1, 180],
  ['sandbags', 4.4, 1.3, 170],
  ['pine', -7.5, -1, 0],
  ['pine', 9.5, -1.5, 60],
  ['pine', -11, -7, 30],
  ['pine', 13, -8, 10],
  ['pine', -14, -13, 80],
  ['dead-tree', 7.6, 1.6, 0],
  ['bush', 5.8, 2.2, 0],
  ['bush', -5.2, 1.4, 40],
  ['big-rock', -8.5, -5.6, 15],
  ['barrier', -1.6, -5.4, 0],
  ['lamppost', -1, -8.6, 0],
]

const TEAM: [kind: SpecialistKind, x: number, y: number, stance: Stance, facing: number][] = [
  ['infiltrator', 1.6, 2.1, 'hide', -100],
  ['spy', 3.1, 2.5, 'stand', -75],
  ['sapper', 4.6, 2.3, 'hide', -95],
]

const bodyAt = (x: number, y: number, facing: number, moving = false): Body => ({
  level: 0,
  x,
  y,
  z: 0,
  facing,
  moving,
  legs: [],
  climbed: 0,
})

const fence = () => {
  const group = new THREE.Group()
  const iron = new THREE.MeshLambertMaterial({ color: 0x3c4a4c })
  for (let x = -18; x <= 18; x += 2) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2, 0.09), iron)
    post.position.set(x, 1, 0)
    group.add(post)
  }
  for (const height of [0.4, 0.9, 1.4, 1.9]) {
    const wire = new THREE.Mesh(new THREE.BoxGeometry(36, 0.025, 0.025), iron)
    wire.position.y = height
    group.add(wire)
  }
  group.position.z = -4
  return group
}

const tower = () => {
  const group = new THREE.Group()
  const wood = new THREE.MeshLambertMaterial({ color: 0x4a3b2b })
  const add = (geometry: THREE.BufferGeometry, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, wood)
    mesh.position.set(x, y, z)
    group.add(mesh)
  }
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) add(new THREE.BoxGeometry(0.18, 7.4, 0.18), x, 3.7, z)
    add(new THREE.BoxGeometry(0.1, 0.7, 2.2), x * 1.1, 5.3, 0)
  }
  add(new THREE.BoxGeometry(2.6, 0.15, 2.6), 0, 4.9, 0)
  add(new THREE.BoxGeometry(2.3, 0.7, 0.1), 0, 5.3, 1.1)
  add(new THREE.ConeGeometry(2.2, 1.1, 4).rotateY(Math.PI / 4), 0, 7.9, 0)
  group.position.set(TOWER[0], 0, TOWER[1])
  return group
}

// A searchlight, both the light and the haze it draws in the air.
const beam = () => {
  const light = new THREE.SpotLight(0xdfeeff, 900, 60, 0.13, 0.5, 1.6)
  light.castShadow = true
  light.shadow.mapSize.set(1024, 1024)
  const material = new THREE.MeshBasicMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, fog: false }) // biome-ignore format: options
  const haze = new THREE.Mesh(new THREE.ConeGeometry(BEAM.radius, BEAM.length, 32, 1, true), material)
  haze.geometry.translate(0, -BEAM.length / 2, 0).rotateX(-Math.PI / 2)
  haze.position.set(TOWER[0], 5.9, TOWER[1])
  light.position.copy(haze.position)
  return { light, haze }
}

// What the title is shown over, until a picture replaces it: the team at the edge of a guarded camp, at night.
export class TitleScene {
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80)
  private readonly searchlight = beam()
  private readonly team = TEAM.map(([kind, x, y, stance, degrees]) => ({
    figure: new Figure(kind, ERA),
    body: bodyAt(x, y, (degrees * Math.PI) / 180),
    stance,
  }))
  private readonly guard: Figure
  private readonly lookout: Figure
  private readonly resizing: ResizeObserver
  private request = 0
  private clock = 0
  private last = performance.now()

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    this.renderer.shadowMap.enabled = true
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.7
    this.scene.background = new THREE.Color(NIGHT)
    this.scene.fog = new THREE.Fog(NIGHT, 12, 34)
    const kinds: GuardKind[] = ['patroller', 'sentry']
    ;[this.guard, this.lookout] = kinds.map((kind) => new Figure(kind, ERA)) as [Figure, Figure]
    this.build()
    this.resizing = new ResizeObserver(() => this.resize())
    this.resizing.observe(canvas)
    this.resize()
    this.draw(performance.now())
  }

  private build(): void {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), surfaceMaterial('grass'))
    const uv = ground.geometry.getAttribute('uv') as THREE.BufferAttribute
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 90, uv.getY(i) * 90)
    ground.receiveShadow = true
    const moon = new THREE.DirectionalLight(0x9cc0f2, 2.6)
    moon.position.set(-9, 12, -10)
    moon.castShadow = true
    moon.shadow.mapSize.set(1024, 1024)
    Object.assign(moon.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 50 })
    const lamp = new THREE.PointLight(0xffb45e, 38, 13, 1.7)
    lamp.position.set(-0.6, 3.4, -8.2)
    const glow = new THREE.PointLight(0xff9a4a, 5, 6, 1.6)
    glow.position.set(3.2, 1.5, 4.2)
    const { light, haze } = this.searchlight
    this.scene.add(ground, fence(), tower(), moon, lamp, glow, light, light.target, haze)
    this.scene.add(new THREE.HemisphereLight(0x6f95b4, 0x22302a, 1.5))
    this.scene.add(this.guard.group, this.lookout.group, ...this.team.map(({ figure }) => figure.group))
    for (const [model, x, y, degrees] of PROPS) void this.place(model, x, y, degrees)
  }

  private async place(model: string, x: number, y: number, degrees: number): Promise<void> {
    const prop = (await loadModel(inEra(model, ERA))).clone()
    for (const mesh of meshesOf(prop)) {
      mesh.castShadow = true
      mesh.receiveShadow = true
    }
    prop.position.set(x, 0, y)
    prop.rotation.y = (degrees * Math.PI) / 180
    this.scene.add(prop)
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.canvas
    if (!clientWidth || !clientHeight) return
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    this.renderer.setSize(clientWidth, clientHeight, false)
    this.camera.aspect = clientWidth / clientHeight
    this.camera.updateProjectionMatrix()
  }

  private draw = (now: number): void => {
    this.clock += Math.min(0.1, (now - this.last) / 1000)
    this.last = now
    this.animate(this.clock)
    this.renderer.render(this.scene, this.camera)
    this.request = requestAnimationFrame(this.draw)
  }

  private animate(time: number): void {
    // Tall screens show the team below the menu, wide ones to its right.
    const tall = this.camera.aspect < 1
    const centre = tall ? 3.1 : 1.5
    this.camera.position.set(centre + Math.sin(time * 0.12) * 0.5, 2.5 + Math.sin(time * 0.17) * 0.1, tall ? 12 : 9.6)
    this.camera.lookAt(centre, tall ? 2.3 : 1.7, -3)

    for (const { figure, body, stance } of this.team) figure.pose(body, stance, false, time)
    this.walkGuard(time)
    const angle = Math.sin(time * BEAM.pace) * BEAM.sweep
    this.lookout.pose({ ...bodyAt(TOWER[0], TOWER[1] + 0.3, Math.PI / 2 + angle * 0.8), z: 4.97 }, 'stand', false, time)
    const { light, haze } = this.searchlight
    light.target.position.set(TOWER[0] - 6 - Math.sin(angle) * 12, 0, TOWER[1] + 11 + Math.cos(time * 0.21) * 1.5)
    haze.lookAt(light.target.position)
  }

  private walkGuard(time: number): void {
    const { from, to, y, speed, rest } = PATROL
    const walk = (to - from) / speed
    const at = time % (2 * (walk + rest))
    const back = at >= walk + rest
    const own = back ? at - walk - rest : at
    const done = Math.min(1, own / walk)
    const x = back ? to + (from - to) * done : from + (to - from) * done
    this.guard.pose(bodyAt(x, y, back ? Math.PI : 0, own < walk), 'stand', false, time)
  }

  dispose(): void {
    cancelAnimationFrame(this.request)
    this.resizing.disconnect()
    this.renderer.dispose()
  }
}
