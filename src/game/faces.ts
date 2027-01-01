import * as THREE from 'three'
import type { Faction, GuardKind, MissionJson, SpecialistKind } from '../shared/mission/schema'
import { Figure, modelOf } from './figure'
import { loadModel } from './models'

const SIZE = 256
const faces = new Map<string, Promise<string>>()
let studio: { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera } | null = null

const openStudio = () => {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.setSize(SIZE, SIZE, false)
  const scene = new THREE.Scene()
  const key = new THREE.DirectionalLight(0xffe2b8, 3.2)
  key.position.set(1.5, 2.6, 2)
  const rim = new THREE.DirectionalLight(0x7fb0ff, 2.4)
  rim.position.set(-2, 2.2, -1.5)
  scene.add(key, rim, new THREE.HemisphereLight(0xbfd0e0, 0x6a6050, 1.3))
  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 10)
  camera.position.set(0.45, 1.6, 1.8)
  camera.lookAt(0, 1.465, 0)
  return { renderer, scene, camera }
}

const shoot = async (kind: SpecialistKind | GuardKind, era: MissionJson['era'], faction?: Faction, suited?: boolean): Promise<string> => {
  await loadModel(modelOf(kind, era, faction, suited))
  const figure = new Figure(kind, era, 0, faction, suited)
  // Dressed as soon as the model is there, a step later.
  await Promise.resolve()
  await Promise.resolve()
  studio ??= openStudio()
  const { renderer, scene, camera } = studio
  figure.pose({ level: 0, x: 0, y: 0, z: 0, facing: Math.PI / 2, moving: false, legs: [], climbed: 0 }, 'stand', false, 0)
  scene.add(figure.group)
  renderer.render(scene, camera)
  scene.remove(figure.group)
  const picture = renderer.domElement.toDataURL()
  figure.dispose()
  return picture
}

// The picture of someone, taken once from their model.
export const faceOf = (kind: SpecialistKind | GuardKind, era: MissionJson['era'], faction?: Faction, suited?: boolean): Promise<string> => {
  const model = modelOf(kind, era, faction, suited)
  const known = faces.get(model)
  if (known) return known
  const face = shoot(kind, era, faction, suited)
  faces.set(model, face)
  return face
}
