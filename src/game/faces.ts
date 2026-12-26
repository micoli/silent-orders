import * as THREE from 'three'
import type { GuardKind, MissionJson, SpecialistKind } from '../shared/mission/schema'
import { Figure, modelOf } from './figure'
import { loadModel } from './models'

const SIZE = 192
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
  scene.add(key, rim, new THREE.HemisphereLight(0xbfd0e0, 0x3a3a30, 0.9))
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 10)
  camera.position.set(0.55, 1.6, 1.75)
  camera.lookAt(0, 1.5, 0)
  return { renderer, scene, camera }
}

const shoot = async (kind: SpecialistKind | GuardKind, era: MissionJson['era']): Promise<string> => {
  await loadModel(modelOf(kind, era))
  const figure = new Figure(kind, era, 0)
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
export const faceOf = (kind: SpecialistKind | GuardKind, era: MissionJson['era']): Promise<string> => {
  const model = modelOf(kind, era)
  const known = faces.get(model)
  if (known) return known
  const face = shoot(kind, era)
  faces.set(model, face)
  return face
}
