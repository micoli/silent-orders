import * as THREE from 'three'
import type { FurnitureJson } from '../shared/mission/schema'
import { loadModel, meshesOf } from './models'

export type Placed = FurnitureJson

const UP = new THREE.Vector3(0, 1, 0)

const instancesOf = async (model: string, places: Placed[]): Promise<THREE.InstancedMesh[]> => {
  const scene = await loadModel(model)
  return meshesOf(scene).map((mesh) => {
    const instances = new THREE.InstancedMesh(mesh.geometry, (mesh.material as THREE.Material).clone(), places.length)
    places.forEach(({ x, y, turn }, i) => {
      const at = new THREE.Matrix4().makeRotationAxis(UP, (-turn * Math.PI) / 2).setPosition(x, 0, y)
      instances.setMatrixAt(i, at.multiply(mesh.matrixWorld))
    })
    instances.castShadow = true
    instances.receiveShadow = true
    instances.userData.casts = true
    return instances
  })
}

// Drawn in one call per model, however many times it is placed.
export const createProps = async (places: Placed[]): Promise<THREE.Group> => {
  const byModel = Map.groupBy(places, ({ model }) => model)
  const group = new THREE.Group()
  const meshes = await Promise.all([...byModel].map(([model, each]) => instancesOf(model, each)))
  return group.add(...meshes.flat())
}
