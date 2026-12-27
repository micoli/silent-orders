import { type LoadModels, loadGltfModels } from '@micoli/glb-viewer/client'
import * as THREE from 'three'
import { clipsOf, POSTURE } from './clips'

const loadModels: LoadModels = async (models, tone) => {
  const loaded = await loadGltfModels(models, tone)
  return loaded.map(({ object: model }, i) => {
    const posture = new THREE.Group()
    posture.name = POSTURE
    posture.add(model)
    // The viewer places the outer group, which the clips must leave alone.
    const object = new THREE.Group().add(posture)
    return { object, clips: clipsOf(models[i]!.key, model) }
  })
}

export default loadModels
