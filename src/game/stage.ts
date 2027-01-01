import * as THREE from 'three'
import { texts } from '../i18n/texts'
import { distance, insideAny, type Point } from '../shared/geometry/polygon'
import { distanceToSegment } from '../shared/geometry/segment'
import { isInSpace, isInVacuum, type Mission } from '../shared/mission/compile'
import { type GuardKind, SPECIALISTS, type Spot } from '../shared/mission/schema'
import { VEHICLES } from '../shared/mission/vehicles'
import { heightOf, near } from '../shared/world/body'
import { isBlended, type Passer } from '../shared/world/crowd'
import type { Guard } from '../shared/world/guard'
import { doubtOf } from '../shared/world/guardMind'
import { ARM_REACH, FOLLOW_SECONDS, HOLOGRAM, MEMORY_SECONDS } from '../shared/world/rules'
import { isLow, isUnderWater, type Specialist } from '../shared/world/specialist'
import { strollerCount } from '../shared/world/strollers'
import type { Vehicle } from '../shared/world/vehicle'
import type { Ward } from '../shared/world/ward'
import type { World } from '../shared/world/world'
import type { Ear } from '../sound/speaker'
import { type AirCost, airStateOf, isAirShown } from './air'
import { clearDistance } from './chaseCamera'
import { Cones } from './cones'
import { Figure, type Look } from './figure'
import { GuardMark } from './guardMark'
import { Label } from './labels'
import { createCeilings, createLevelMesh, type LevelMesh } from './levelMesh'
import { lightingOf } from './lighting'
import { Machine } from './machine'
import { dashedRing, isUnheard, noiseRing, RingClip } from './noiseRings'
import { Passers, type Walking } from './passers'
import { PlanMarks, type ShownStep } from './planMarks'
import { RadioSigns } from './radioSigns'
import { guardStanceOf, stanceOf, wardStanceOf } from './stances'
import { createSurroundings } from './surroundings'
import { Things } from './things'
import { VARIANTS, variantName } from './variants'
import { Vehicles } from './vehicles'
import { VisibleArea } from './visibleArea'
import { createWatchtowers } from './watchtower'

const ELEVATION = (52 * Math.PI) / 180
const DISTANCE = 70
// How opaque a guard just out of sight is.
const REMEMBERED = 0.55
const SPAN = { min: 7, start: 14, max: 34, widest: 42 }
// How deep someone swims, for only their back to show.
const DRAUGHT = 0.12
const DIVED = 0.6
// How opaque a teammate between the camera and the one followed is.
const IN_THE_WAY = 0.3
// How high the ear is, for each cell in view.
const EAR_HEIGHT = 0.4
// The third person view: how far behind, how high, and how far ahead it looks.
const CHASE = { min: 1.5, start: 3.5, max: 7, fov: 65, height: 2.3, ceiling: 2.9, ahead: 1, aim: 0.8, turn: 0.006 }

const ring = (radius: number, color: number, depthTest = false) => {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(radius - 0.08, radius, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color, transparent: true, depthTest }),
  )
  mesh.renderOrder = 2
  mesh.visible = false
  return mesh
}

const blast = () => {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true }))
  mesh.visible = false
  return mesh
}

// A translucent shape of someone, until holograms are drawn.
const hologram = () => {
  const geometry = new THREE.CapsuleGeometry(0.22, 1.1, 4, 12).translate(0, 0.8, 0)
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: 0x6fe8ff, transparent: true, depthWrite: false }))
  mesh.visible = false
  return mesh
}

const TRACERS = 6
const HOLOGRAMS = 3
const PULSES = 3
const NOISES = 4

export interface Scene {
  world: World
  // As shown now, between two steps of the world.
  specialists: Specialist[]
  wards: Ward[]
  passers: Passer[]
  strollers: Walking[]
  guards: Guard[]
  vehicles: Vehicle[]
  // The guards whose cone is shown.
  coned: Guard[]
  // Who an ability can be used on.
  targets: { x: number; y: number; z: number }[]
  // How far the selected specialist can aim, and from where.
  range: { reach: number; from: Spot } | null
  planned: ShownStep[]
  // The lead first.
  selection: readonly number[]
  // What the walk under way costs, beside its goal.
  goalAir: AirCost | null
  // What a walk to a spot the player is looking at would cost.
  peek: { at: Spot; walk: AirCost | null; run: AirCost | null } | null
  viewed: number
  sightShown: boolean
  time: number
}

const MACHINE_MODELS = { camera: 'camera', drone: 'quadcopter', dog: 'dog' }

// What someone in uniform looks like.
const LOOKS: Record<string, 'patroller' | 'officer'> = { guard: 'patroller', officer: 'officer' }

export class Stage {
  readonly centre: Point = { x: 0, y: 0 }
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly overhead = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200)
  private readonly chase = new THREE.PerspectiveCamera(CHASE.fov, 1, 0.1, 200)
  private readonly raycaster = new THREE.Raycaster()
  private readonly layers: LevelMesh[]
  private readonly figures: Figure[]
  private readonly wards: { figure: Figure; mark: THREE.Mesh }[]
  private readonly guards = new Map<number, { figure: Figure | Machine; mark: GuardMark }>()
  private readonly vehicles = new Vehicles()
  private readonly awake = new Set<number>()
  private readonly cones: Cones
  private readonly targetRings = Array.from({ length: 12 }, () => ring(0.55, 0xd9a441))
  private readonly noiseRings = Array.from({ length: NOISES }, noiseRing)
  private readonly holograms = Array.from({ length: HOLOGRAMS }, hologram)
  private readonly pulseRings = Array.from({ length: PULSES }, noiseRing)
  private readonly tracers = Array.from(
    { length: TRACERS },
    () => new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffe9a0 })),
  )
  private readonly selection = ring(0.5, 0x8fe08a, true)
  private readonly ripples: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>[]
  private readonly goal = ring(0.28, 0xf2eee2)
  private readonly followers = Array.from({ length: SPECIALISTS.length - 1 }, () => ring(0.4, 0x8fe08a, true))
  private readonly things = new Things()
  // Under the feet of whoever the passers-by hide.
  private readonly blended = SPECIALISTS.map(() => ring(0.66, 0x7fd4ff, true))
  private readonly passers: Passers
  private readonly strollers: Passers
  private readonly rangeRing = new THREE.Mesh(
    new THREE.RingGeometry(0.985, 1, 64).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xd9a441, transparent: true, depthTest: false }),
  )
  private readonly planMarks = new PlanMarks()
  // Under each figure in the vacuum.
  private readonly airMarks: Label[]
  private readonly goalLabel = new Label({ x: 0.1, y: 0.5 })
  private readonly peekLabel = new Label({ x: 0.5, y: -1.3 })
  private readonly radioSigns: RadioSigns | null
  private readonly ringClip: RingClip | null
  private readonly solidRing: THREE.BufferGeometry
  private readonly silentRing = dashedRing()
  private readonly blasts = Array.from({ length: 3 }, blast)
  private readonly sight: VisibleArea
  private readonly resizing: ResizeObserver
  private span = SPAN.start
  private yaw = Math.PI / 4
  private shownYaw = Math.PI / 4
  // Whether `look` chose the angle of this frame, which then must not drift back to the player's.
  private isLed = false
  private shownViewed = -1
  private chaseWanted = false
  // False while the camera is led elsewhere, even when asked for.
  private isChasing = false
  private back = CHASE.start
  private reach = CHASE.start
  // The angle of the overhead view, to come back to.
  private overheadYaw = this.yaw
  private shownMission: Mission

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly mission: Mission,
  ) {
    this.shownMission = mission
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    this.renderer.shadowMap.enabled = true
    const { background, sky, ground, ambient } = lightingOf(mission)
    this.scene.background = new THREE.Color(background)
    this.scene.add(new THREE.HemisphereLight(sky, ground, ambient), ...this.sun())
    this.layers = [
      ...mission.levels.map((level) => createLevelMesh(level, mission)),
      ...createCeilings(mission),
      ...createWatchtowers(mission),
    ]
    this.figures = mission.team.map(({ specialist }) => new Figure(specialist, mission.era, undefined, mission.faction))
    this.ripples = this.figures.map(() => ring(0.6, 0xdff3ff, true))
    this.wards = mission.wards.flatMap(({ look, members }) =>
      members.map((_, member) => {
        const drawing = variantName(look, member % (VARIANTS[look] ?? 1)) as Look
        return { figure: new Figure(drawing, mission.era), mark: ring(0.4, 0x7fb0ff, true) }
      }),
    )
    this.airMarks = mission.airRooms ? mission.team.map(() => new Label({ x: 0.5, y: 1.15 })) : []
    this.radioSigns = mission.airRooms ? new RadioSigns() : null
    const ringMaterials = this.noiseRings.map(({ material }) => material)
    this.ringClip = mission.airRooms ? new RingClip(mission, ringMaterials) : null
    this.solidRing = this.noiseRings[0]!.geometry
    this.passers = new Passers(
      mission.crowds.reduce((sum, { members }) => sum + members, 0),
      mission.era,
    )
    this.strollers = new Passers(strollerCount(mission), mission.era)
    const wards = this.wards.flatMap(({ figure, mark }) => [figure.group, mark])
    this.scene.add(this.passers.group, this.strollers.group, ...this.blended, ...wards)
    this.cones = new Cones(mission)
    this.sight = new VisibleArea(mission)
    this.scene.add(createSurroundings(mission))
    this.scene.add(...this.layers.map(({ group }) => group), ...this.figures.map(({ group }) => group))
    this.scene.add(this.selection, ...this.followers, this.goal, this.sight.mesh, ...this.cones.meshes)
    this.scene.add(this.things.group, this.vehicles.group, this.rangeRing, this.planMarks.group, ...this.blasts, ...this.ripples)
    this.scene.add(...this.targetRings, ...this.noiseRings, ...this.tracers, ...this.holograms, ...this.pulseRings)
    for (const tracer of this.tracers) tracer.frustumCulled = false
    this.scene.add(this.goalLabel.sprite, this.peekLabel.sprite, ...this.airMarks.map(({ sprite }) => sprite))
    if (this.radioSigns) this.scene.add(this.radioSigns.group)
    this.resizing = new ResizeObserver(() => this.resize())
    this.resizing.observe(canvas)
    this.resize()
  }

  private sun(): THREE.Object3D[] {
    const { width, height } = this.mission
    const { sun: colour, strength } = lightingOf(this.mission)
    const sun = new THREE.DirectionalLight(colour, strength)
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

  private get camera(): THREE.Camera {
    return this.isChasing ? this.chase : this.overhead
  }

  get unitsPerPixel(): number {
    if (this.isChasing) return (2 * Math.tan((CHASE.fov * Math.PI) / 360) * (this.reach + 1)) / this.canvas.clientHeight
    return this.span / Math.min(this.canvas.clientWidth, this.canvas.clientHeight)
  }

  // `facing` is where whoever is followed looks, to start behind them.
  setChase(wanted: boolean, facing: number): void {
    if (wanted === this.chaseWanted) return
    this.chaseWanted = wanted
    if (wanted) this.overheadYaw = this.yaw
    this.yaw = wanted ? Math.atan2(-Math.cos(facing), -Math.sin(facing)) : this.overheadYaw
    this.shownYaw = this.yaw
  }

  pan(dx: number, dy: number): void {
    // Behind someone, dragging turns around them.
    if (this.isChasing) {
      this.yaw -= dx * CHASE.turn
      this.shownYaw = this.yaw
      return
    }
    const right = -dx * this.unitsPerPixel
    const back = (-dy * this.unitsPerPixel) / Math.sin(ELEVATION)
    const [sin, cos] = [Math.sin(this.shownYaw), Math.cos(this.shownYaw)]
    this.centreOn({ x: this.centre.x + cos * right + sin * back, y: this.centre.y - sin * right + cos * back })
  }

  centreOn({ x, y }: Point): void {
    this.centre.x = THREE.MathUtils.clamp(x, 0, this.mission.width)
    this.centre.y = THREE.MathUtils.clamp(y, 0, this.mission.height)
  }

  // Goes part of the way to a view, all of it for a `share` of 1, at the angle the player chose.
  approach({ x, y, span }: Point & { span: number }, share: number): void {
    this.centreOn({ x: THREE.MathUtils.lerp(this.centre.x, x, share), y: THREE.MathUtils.lerp(this.centre.y, y, share) })
    this.span = THREE.MathUtils.lerp(this.span, THREE.MathUtils.clamp(span, SPAN.min, SPAN.widest), share)
  }

  // Places the camera at once, `yaw` radians away from where the player turned it.
  look({ x, y, span, yaw }: Point & { span: number; yaw: number }): void {
    this.centreOn({ x, y })
    this.span = THREE.MathUtils.clamp(span, SPAN.min, SPAN.widest)
    this.shownYaw = this.yaw + yaw
    this.isLed = true
  }

  // Keeps what is shown at a point of the screen where it is; without one, the centre of the view.
  zoom(factor: number, at?: Point): void {
    if (this.isChasing) {
      this.back = THREE.MathUtils.clamp(this.back * factor, CHASE.min, CHASE.max)
      return
    }
    const before = this.span
    this.span = THREE.MathUtils.clamp(before * factor, SPAN.min, SPAN.max)
    if (!at) return
    const { left, top, width, height } = this.canvas.getBoundingClientRect()
    const moved = 1 - before / this.span
    this.pan((at.x - left - width / 2) * moved, (at.y - top - height / 2) * moved)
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
      // Above the horizon, the ray meets no floor.
      if (reach < 0) continue
      const point = { x: origin.x + direction.x * reach, y: origin.z + direction.z * reach }
      if (insideAny(floors, point)) return { level: index, ...point }
    }
    return null
  }

  toScreen({ x, y }: Point, z: number): Point {
    const at = new THREE.Vector3(x, z, y).project(this.camera)
    const { left, top, width, height } = this.canvas.getBoundingClientRect()
    // Behind the camera, nothing can be pointed at.
    if (at.z > 1) return { x: Infinity, y: Infinity }
    return { x: left + ((at.x + 1) / 2) * width, y: top + ((1 - at.y) / 2) * height }
  }

  // Over what is looked at, the higher the wider the view, and turned like the camera.
  get ear(): Ear {
    const [sin, cos] = [Math.sin(this.shownYaw), Math.cos(this.shownYaw)]
    const [rise, run] = [Math.sin(ELEVATION), Math.cos(ELEVATION)]
    return {
      ...this.centre,
      z: this.span * EAR_HEIGHT,
      forward: { x: -sin * run, y: -cos * run, z: -rise },
      up: { x: -sin * rise, y: -cos * rise, z: run },
    }
  }

  render(scene: Scene, seconds: number): void {
    const { world, specialists, selection, viewed, sightShown, time } = scene
    this.showCuts(world.mission)
    this.things.update(world, viewed, time)
    for (const layer of this.layers) layer.update?.(world)
    const who = specialists[selection[0]!]!
    const chasing = this.chaseWanted && !this.isLed
    if (chasing !== this.isChasing) {
      this.isChasing = chasing
      this.shownViewed = -1
    }
    this.placeCamera(seconds, who)
    if (viewed !== this.shownViewed) for (const layer of this.layers) layer.view(viewed, chasing)
    specialists.forEach((each, i) => {
      this.figures[i]!.wear(LOOKS[each.uniform ?? 'none'] ?? each.kind, !!each.uniform && !each.suitlessUniform)
      this.figures[i]!.pose(each.wet ? { ...each, z: each.z - DRAUGHT } : each, stanceOf(each), each.running, time)
      const opacity = isUnderWater(each) ? DIVED : 1
      const inTheWay = this.isChasing && each !== who && this.isBeforeCamera(each, who)
      this.figures[i]!.fade(inTheWay ? IN_THE_WAY : opacity, isUnderWater(each))
      this.drawRipple(this.ripples[i]!, each, isInSpace(world.mission, each), time)
    })
    this.selection.visible = true
    this.selection.position.set(who.x, who.z + 0.05, who.y)
    this.drawFollowers(specialists, selection)
    this.drawWards(scene)
    this.passers.update(scene.passers, viewed, time)
    this.strollers.update(scene.strollers, viewed, time)
    this.drawBlended(scene)
    const goal = who.legs.at(-1)?.to
    this.goal.visible = !!goal
    if (goal) this.goal.position.set(goal.x, this.mission.levels[goal.level]!.base + 0.05, goal.y)

    this.sight.mesh.visible = sightShown
    if (sightShown) this.sight.update(who, viewed)
    this.drawBlows(scene)
    this.vehicles.update(world, scene.vehicles)
    this.drawGuards(scene)
    this.cones.update(scene.coned, viewed, isLow(who), seconds)
    this.drawEvents(scene)
    this.drawDevices(scene)
    this.drawAir(scene)
    this.radioSigns?.update(world, scene.guards, this.unitsPerPixel)
    this.shownViewed = viewed
    this.renderer.render(this.scene, this.camera)
  }

  private drawWards({ world, wards, viewed, time }: Scene): void {
    wards.forEach((ward, i) => {
      const { figure, mark } = this.wards[i]!
      const { tied, taken } = world.escorts[ward.group]!
      figure.tie(tied, false)
      figure.pose(ward, wardStanceOf(ward, tied), ward.running, time)
      figure.group.visible = ward.level <= viewed && !ward.gone
      mark.visible = figure.group.visible && ward.condition === 'up' && !ward.safe && (!taken || world.escorts[ward.group]!.by === null)
      mark.position.set(ward.x, ward.z + 0.05, ward.y)
    })
  }

  private drawBlended({ world, specialists, viewed }: Scene): void {
    this.blended.forEach((mesh, i) => {
      const who = specialists[i]
      mesh.visible = !!who && who.level <= viewed && isBlended(world.mission, world.specialists[i]!, world.time)
      if (mesh.visible) mesh.position.set(who!.x, who!.z + 0.06, who!.y)
    })
  }

  private drawFollowers(specialists: Specialist[], [, ...others]: readonly number[]): void {
    this.followers.forEach((mesh, i) => {
      const who = specialists[others[i]!]
      mesh.visible = !!who
      if (who) mesh.position.set(who.x, who.z + 0.05, who.y)
    })
  }

  // Around a swimmer at the surface, wider and fainter as it goes.
  private drawRipple(mesh: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>, who: Specialist, adrift: boolean, time: number): void {
    mesh.visible = who.wet && !who.crawling && !adrift
    if (!mesh.visible) return
    const age = (time * (who.moving ? 1.2 : 0.5)) % 1
    mesh.position.set(who.x, who.z + 0.04, who.y)
    mesh.scale.setScalar(0.6 + age)
    mesh.material.opacity = 0.7 * (1 - age)
  }

  private showCuts(mission: Mission): void {
    if (mission === this.shownMission) return
    this.shownMission = mission
    this.ringClip?.show(mission)
    this.cones.mission = mission
    this.sight.mission = mission
    mission.levels.forEach((level, i) => this.layers[i]!.refence?.(level, mission))
    this.shownViewed = -1
  }

  // Shows the blow of whoever just took a guard down with their hands.
  private drawBlows({ guards, specialists }: Scene): void {
    for (const guard of guards) {
      const awake = guard.condition === 'up' || guard.condition === 'crying'
      const fell = !awake && this.awake.has(guard.id)
      if (awake) this.awake.add(guard.id)
      else this.awake.delete(guard.id)
      if (!fell) continue
      const by = specialists.findIndex((who) => (who.kind === 'infiltrator' || who.kind === 'handler') && near(who, guard, ARM_REACH + 0.2))
      this.figures[by]?.strike()
    }
  }

  private drawGuards({ world, guards, vehicles, time }: Scene): void {
    const { sightings, time: now } = world
    for (const [id, { figure, mark }] of this.guards) {
      if (guards.some((guard) => guard.id === id)) continue
      this.scene.remove(figure.group, mark.sprite)
      figure.dispose()
      mark.dispose()
      this.guards.delete(id)
    }
    for (const guard of guards) {
      const { figure, mark } = this.guards.get(guard.id) ?? this.addGuard(guard)
      const known = sightings.get(guard.id)
      figure.group.visible = !!known
      mark.sprite.visible = false
      if (!known) continue
      const isMemory = !known.visible && guard.condition === 'up'
      const left = isMemory && guard.kind !== 'camera' ? 1 - Math.max(0, now - known.since - FOLLOW_SECONDS) / MEMORY_SECONDS : 1
      figure.fade(known.visible ? 1 : REMEMBERED * left, isMemory)
      const shown = known.visible ? guard : { ...guard, ...known, moving: false }
      if (figure instanceof Machine) {
        const isEating = known.visible && world.steaks.some(({ dog, eaten }) => dog === guard.id && eaten > 0)
        figure.pose(shown, time, isEating)
      } else {
        const { ride } = guard
        const seat = ride?.aboard ? VEHICLES[vehicles[ride.vehicle]!.model]!.seats[ride.seat]! : null
        if (seat?.height === null) figure.group.visible = false
        figure.pose({ ...shown, z: shown.z + (seat?.height ?? 0) }, guardStanceOf(guard), guard.state === 'alert', time)
        figure.tie(guard.tied, guard.gagged)
        figure.wear(guard.kind as GuardKind, guard.suit)
      }
      if (known.visible) mark.update(guard, doubtOf(world, guard))
    }
  }

  private addGuard({ id, kind, suit }: Guard) {
    const isMachine = kind === 'camera' || kind === 'drone' || kind === 'dog'
    const { era, faction } = this.mission
    const figure = isMachine ? new Machine(MACHINE_MODELS[kind]) : new Figure(kind, era, undefined, faction, suit)
    const shown = { figure, mark: new GuardMark() }
    this.guards.set(id, shown)
    this.scene.add(shown.figure.group, shown.mark.sprite)
    return shown
  }

  // Holograms flicker, the more as they are about to go; a pulse is a ring that spreads.
  private drawDevices({ world: { holograms, pulses }, time }: Scene): void {
    this.holograms.forEach((mesh, i) => {
      const each = holograms[i]
      mesh.visible = !!each
      if (!each) return
      mesh.position.set(each.x, heightOf(each.level), each.y)
      mesh.material.opacity = (0.35 + 0.15 * Math.sin(time * 9)) * Math.min(1, 0.3 + (each.left / HOLOGRAM.seconds) * 2)
    })
    this.pulseRings.forEach((mesh, i) => {
      const each = pulses[i]
      mesh.visible = !!each
      if (!each) return
      mesh.position.set(each.x, each.z + 0.07, each.y)
      mesh.scale.setScalar(each.radius * Math.min(1, 0.2 + each.age * 3))
      mesh.material.opacity = Math.max(0, 1 - each.age * 1.8)
    })
  }

  private drawAir({ world, specialists, goalAir, peek, selection, viewed }: Scene): void {
    if (!world.mission.airRooms) return
    const { unitsPerPixel } = this
    this.airMarks.forEach((mark, i) => {
      const who = specialists[i]!
      const share = who.supply / world.mission.airSupply
      if (who.condition === 'dead' || who.level > viewed || !isAirShown(share, isInVacuum(world.mission, who))) return mark.hide()
      const state = airStateOf(share)
      const percent = Math.ceil(share * 100)
      mark.show(state === 'out' ? texts.airOut : `${percent} %`, state === 'ok' ? 'plain' : state, percent / 100)
      mark.resize(unitsPerPixel)
      mark.sprite.position.set(who.x, who.z, who.y)
    })
    const goal = specialists[selection[0]!]!.legs.at(-1)?.to
    if (goal && goalAir) {
      this.goalLabel.show(texts.airCost(goalAir.percent), goalAir.tone)
      this.goalLabel.resize(unitsPerPixel)
      this.goalLabel.sprite.position.set(goal.x, this.mission.levels[goal.level]!.base, goal.y)
    } else this.goalLabel.hide()
    const { walk, run, at } = peek ?? {}
    if (!at || !walk) return this.peekLabel.hide()
    const text = run ? `${texts.airCost(walk.percent)} · ${texts.runCost(run.percent)}` : texts.airCost(walk.percent)
    this.peekLabel.show(text, walk.tone)
    this.peekLabel.resize(unitsPerPixel)
    this.peekLabel.sprite.position.set(at.x, this.mission.levels[at.level]!.base, at.y)
  }

  private drawEvents({ world: { mission, noises, shots, blasts }, targets, planned, range }: Scene): void {
    this.rangeRing.visible = range !== null
    if (range) {
      const { from, reach } = range
      this.rangeRing.position.set(from.x, heightOf(from.level) + 0.06, from.y)
      this.rangeRing.scale.setScalar(reach)
    }
    this.planMarks.update(planned, this.unitsPerPixel)
    this.blasts.forEach((mesh, i) => {
      const each = blasts[i]
      mesh.visible = !!each
      if (!each) return
      mesh.position.set(each.x, each.z + 0.3, each.y)
      mesh.scale.setScalar(each.radius * Math.min(1, 0.3 + each.age * 3))
      mesh.material.opacity = Math.max(0, 0.85 - each.age * 1.6)
    })
    this.targetRings.forEach((mesh, i) => {
      const target = targets[i]
      mesh.visible = !!target
      if (target) mesh.position.set(target.x, target.z + 0.06, target.y)
    })
    const latest = noises.slice(-NOISES)
    this.noiseRings.forEach((mesh, i) => {
      const noise = latest[i]
      mesh.visible = !!noise
      if (!noise) return
      mesh.geometry = isUnheard(mission, noise) ? this.silentRing : this.solidRing
      this.ringClip?.keep(mesh.material, noise)
      mesh.position.set(noise.x, noise.z + 0.05, noise.y)
      mesh.scale.setScalar(noise.radius * Math.min(1, 0.4 + noise.age * 2))
      mesh.material.opacity = Math.max(0, 0.8 - noise.age)
    })
    this.tracers.forEach((line, i) => {
      const shot = shots[i]
      line.visible = !!shot
      if (!shot) return
      const { from, to } = shot
      line.geometry.setFromPoints([new THREE.Vector3(from.x, from.z + 0.7, from.y), new THREE.Vector3(to.x, to.z + 0.7, to.y)])
    })
  }

  // Behind whoever is followed, brought closer at once by a wall, and let back gently.
  private placeChase(seconds: number, who: Specialist): void {
    this.centreOn(who)
    const behind = { x: Math.sin(this.shownYaw), y: Math.cos(this.shownYaw) }
    const clear = clearDistance(this.shownMission.levels[who.level]!.barriers, who, behind, this.back)
    this.reach = Math.min(clear, this.reach + (clear - this.reach) * Math.min(1, seconds * 4))
    // Rises as it gets closer, so as not to end up inside the head.
    const height = Math.min(CHASE.ceiling, CHASE.height + Math.max(0, CHASE.start - this.reach) * 0.25)
    this.chase.aspect = this.canvas.clientWidth / this.canvas.clientHeight
    this.chase.position.set(who.x + behind.x * this.reach, who.z + height, who.y + behind.y * this.reach)
    this.chase.lookAt(who.x - behind.x * CHASE.ahead, who.z + CHASE.aim, who.y - behind.y * CHASE.ahead)
    this.chase.updateProjectionMatrix()
    this.chase.updateMatrixWorld()
  }

  private isBeforeCamera(other: Specialist, who: Specialist): boolean {
    const eye = { x: this.chase.position.x, y: this.chase.position.z }
    return other.level === who.level && distanceToSegment({ a: eye, b: who }, other) < 0.6 && distance(eye, other) < distance(eye, who)
  }

  private placeCamera(seconds: number, who: Specialist): void {
    if (!this.isLed) this.shownYaw += (this.yaw - this.shownYaw) * Math.min(1, seconds * 9)
    this.isLed = false
    if (this.isChasing) return this.placeChase(seconds, who)
    const half = this.unitsPerPixel / 2
    const { clientWidth, clientHeight } = this.canvas
    Object.assign(this.overhead, {
      left: -clientWidth * half,
      right: clientWidth * half,
      top: clientHeight * half,
      bottom: -clientHeight * half,
    })
    const back = Math.cos(ELEVATION) * DISTANCE
    this.overhead.position.set(
      this.centre.x + Math.sin(this.shownYaw) * back,
      Math.sin(ELEVATION) * DISTANCE,
      this.centre.y + Math.cos(this.shownYaw) * back,
    )
    this.overhead.lookAt(this.centre.x, 0, this.centre.y)
    this.overhead.updateProjectionMatrix()
    this.overhead.updateMatrixWorld()
  }

  dispose(): void {
    this.resizing.disconnect()
    for (const { mark } of this.guards.values()) mark.dispose()
    this.vehicles.dispose()
    this.planMarks.dispose()
    for (const label of [this.goalLabel, this.peekLabel, ...this.airMarks]) label.dispose()
    this.radioSigns?.dispose()
    this.ringClip?.dispose()
    this.solidRing.dispose()
    this.silentRing.dispose()
    this.scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh || object instanceof THREE.Points)) return
      object.geometry.dispose()
      ;(object.material as THREE.Material).dispose()
    })
    this.renderer.dispose()
  }
}
