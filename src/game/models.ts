import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const loader = new GLTFLoader()
const cache = new Map<string, Promise<THREE.Object3D>>()

// The shared model: whoever changes it must clone it first.
export const loadModel = (name: string): Promise<THREE.Object3D> => {
  const cached = cache.get(name)
  if (cached) return cached
  const model = loader.loadAsync(`${import.meta.env.BASE_URL}models/${name}.glb`).then(({ scene }) => {
    scene.updateMatrixWorld(true)
    return scene
  })
  cache.set(name, model)
  return model
}

export const meshesOf = (object: THREE.Object3D): THREE.Mesh[] => {
  const meshes: THREE.Mesh[] = []
  object.traverse((child) => {
    if (child instanceof THREE.Mesh) meshes.push(child)
  })
  return meshes
}
