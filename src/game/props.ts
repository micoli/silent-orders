import * as THREE from 'three'
import type { FurnitureJson } from '../shared/mission/schema'
import { SWAYS, sway } from './beasts'
import { loadModel, meshesOf } from './models'
import { variantOf, variationOf } from './variation'

export type Placed = FurnitureJson

const UP = new THREE.Vector3(0, 1, 0)

// How bright a piece is drawn, from 0 to 1.
type Shade = (place: Placed) => number

const FULL: Shade = () => 1

const instancesOf = async (model: string, places: Placed[], shade: Shade): Promise<THREE.InstancedMesh[]> => {
  const scene = await loadModel(model)
  return meshesOf(scene).map((mesh) => {
    const instances = new THREE.InstancedMesh(mesh.geometry, (mesh.material as THREE.Material).clone(), places.length)
    const placed = places.map((place, i) => {
      const { x, y, turn } = place
      const { angle, scale, tint } = variationOf(place)
      const at = new THREE.Matrix4()
        .makeRotationAxis(UP, (-turn * Math.PI) / 2 + angle)
        .scale(scale)
        .setPosition(x, 0, y)
      instances.setMatrixAt(i, at.clone().multiply(mesh.matrixWorld))
      instances.setColorAt(i, tint.multiplyScalar(shade(place)))
      return at
    })
    const motion = SWAYS[mesh.name]
    if (motion) sway(instances, placed, mesh.matrixWorld, motion)
    instances.castShadow = true
    instances.receiveShadow = true
    instances.userData.casts = true
    instances.userData.places = places
    return instances
  })
}

// Drawn in one call per model and variant, however many times it is placed.
export const createProps = async (places: Placed[], shade = FULL): Promise<THREE.Group> => {
  const group = new THREE.Group()
  if (!places.length) return group
  const byModel = Map.groupBy(places, variantOf)
  const meshes = await Promise.all([...byModel].map(([model, each]) => instancesOf(model, each, shade)))
  return group.add(...meshes.flat())
}
