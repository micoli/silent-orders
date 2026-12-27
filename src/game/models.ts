import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const loader = new GLTFLoader()
const cache = new Map<string, Promise<THREE.Object3D>>()

const ATTEMPTS = 4
const RETRY_DELAY = 500

// A request lost on a weak network must not leave the model missing until the page is reloaded.
const fetchScene = async (url: string, attempt = 1): Promise<THREE.Object3D> => {
  try {
    const { scene } = await loader.loadAsync(url)
    scene.updateMatrixWorld(true)
    return scene
  } catch (error) {
    if (attempt === ATTEMPTS) throw error
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY * attempt))
    return fetchScene(url, attempt + 1)
  }
}

// The shared model: whoever changes it must clone it first.
export const loadModel = (name: string): Promise<THREE.Object3D> => {
  const cached = cache.get(name)
  if (cached) return cached
  const model = fetchScene(`${import.meta.env.BASE_URL}models/${name}.glb`)
  cache.set(name, model)
  model.catch(() => cache.delete(name))
  return model
}

export const meshesOf = (object: THREE.Object3D): THREE.Mesh[] => {
  const meshes: THREE.Mesh[] = []
  object.traverse((child) => {
    if (child instanceof THREE.Mesh) meshes.push(child)
  })
  return meshes
}
