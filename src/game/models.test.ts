import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadModel } from './models'

const found = { scene: new THREE.Group() } as never

describe('loadModel', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('tries again after a lost request', async () => {
    vi.useFakeTimers()
    const load = vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockRejectedValueOnce(new Error('lost')).mockResolvedValue(found)
    const model = loadModel('hut')
    await vi.runAllTimersAsync()
    await expect(model).resolves.toBeInstanceOf(THREE.Group)
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('forgets a model that never arrived', async () => {
    vi.useFakeTimers()
    const load = vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockRejectedValue(new Error('lost'))
    const failed = expect(loadModel('well')).rejects.toThrow('lost')
    await vi.runAllTimersAsync()
    await failed
    load.mockResolvedValue(found)
    await expect(loadModel('well')).resolves.toBeInstanceOf(THREE.Group)
  })
})
