import * as THREE from 'three'
import type { Mission } from '../shared/mission/compile'
import { LIGHTING } from './lighting'
import { surfaceMaterial } from './surfaces'

const MARGIN = 16
const PIXELS = 256

// Opaque next to the map, gone at the margin.
const fading = (width: number, height: number) => {
  const canvas = document.createElement('canvas')
  canvas.width = PIXELS
  canvas.height = PIXELS
  const pen = canvas.getContext('2d')!
  const image = pen.createImageData(PIXELS, PIXELS)
  const outside = (at: number, size: number) => Math.max(0, Math.abs((at / PIXELS - 0.5) * (size + 2 * MARGIN)) - size / 2)
  for (let y = 0; y < PIXELS; y++) {
    for (let x = 0; x < PIXELS; x++) {
      const gap = Math.hypot(outside(x + 0.5, width), outside(y + 0.5, height)) / MARGIN
      const i = (y * PIXELS + x) * 4
      image.data[i + 1] = 255 * Math.max(0, 1 - gap) ** 1.6
      image.data[i + 3] = 255
    }
  }
  pen.putImageData(image, 0, 0)
  return new THREE.CanvasTexture(canvas)
}

// The land around the map, fading into the dark, where nobody goes.
export const createSurroundings = ({ width, height, ground, light }: Mission): THREE.Mesh => {
  const geometry = new THREE.PlaneGeometry(width + 2 * MARGIN, height + 2 * MARGIN).rotateX(-Math.PI / 2)
  const position = geometry.getAttribute('position')
  geometry.setAttribute('uv1', geometry.getAttribute('uv').clone())
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) + width / 2, -position.getZ(i) - height / 2)
  const material = surfaceMaterial(ground)
  material.alphaMap = fading(width, height)
  material.alphaMap.channel = 1
  material.transparent = true
  material.depthWrite = false
  // Darker than the ground of the map, so that its edge stays clear.
  material.color.set(LIGHTING[light].background).lerp(new THREE.Color(0xffffff), 0.45)
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(width / 2, -0.03, height / 2)
  mesh.renderOrder = -1
  return mesh
}
