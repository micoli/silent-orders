import * as THREE from 'three'
import type { SurfaceKind } from '../shared/mission/schema'

interface Look {
  base: string
  specks: string[]
  // Draws joints every so many cells.
  joints?: { every: number; color: string; staggered?: boolean }
  blades?: string[]
}

const LOOKS: Record<SurfaceKind, Look> = {
  grass: { base: '#6f8353', specks: ['#647849', '#7a8e5d', '#5f7446'], blades: ['#5d7244', '#83976a'] },
  dirt: { base: '#8a7355', specks: ['#7d684c', '#96805f'] },
  sand: { base: '#cdb888', specks: ['#c1ab7a', '#d8c597'] },
  snow: { base: '#dfe7ec', specks: ['#d3dde4', '#eaf1f5'] },
  road: { base: '#5c5e60', specks: ['#545658', '#666869'] },
  concrete: { base: '#a19d93', specks: ['#98948a', '#aaa69c'], joints: { every: 2, color: '#8b877d' } },
  wood: { base: '#a67c4e', specks: ['#9c7347', '#b08656'], joints: { every: 0.5, color: '#855f39', staggered: true } },
  tile: { base: '#c4c7c1', specks: ['#bcbfb9', '#ccd0ca'], joints: { every: 1, color: '#9ea29c' } },
  carpet: { base: '#7d3f3c', specks: ['#743834', '#874744'] },
  metal: { base: '#7e858c', specks: ['#777e85', '#878e95'], joints: { every: 1, color: '#626970' } },
  regolith: { base: '#9a6b50', specks: ['#8a5d45', '#a97a5c', '#7c5340'] },
  deck: { base: '#737d8a', specks: ['#6d7683', '#7a8491'], joints: { every: 2, color: '#4d5561', staggered: true } },
  water: { base: '#3d6f8c', specks: ['#4a7f9c', '#36657f'] },
  space: { base: '#0c0f1a', specks: ['#141a2b', '#0a0c14', '#2a3148'] },
}
const CELLS = 4
const PIXELS_PER_CELL = 48
const SIZE = CELLS * PIXELS_PER_CELL
const PATCHES = 420
const BLADES = 260

// Drawn again across the borders it overlaps, so that the texture repeats without a seam.
const repeated = (pen: CanvasRenderingContext2D, x: number, y: number, reach: number, draw: () => void) => {
  for (const dx of [-SIZE, 0, SIZE]) {
    for (const dy of [-SIZE, 0, SIZE]) {
      const [left, top] = [x + dx, y + dy]
      if (left < -reach || top < -reach || left > SIZE + reach || top > SIZE + reach) continue
      pen.save()
      pen.translate(left, top)
      draw()
      pen.restore()
    }
  }
}

const drawPatch = (pen: CanvasRenderingContext2D, color: string) => {
  const radius = 4 + Math.random() * 14
  const [turn, flat] = [Math.random() * Math.PI, 0.5 + Math.random() * 0.5]
  const fill = pen.createRadialGradient(0, 0, 0, 0, 0, radius)
  fill.addColorStop(0, `${color}a0`)
  fill.addColorStop(1, `${color}00`)
  repeated(pen, Math.random() * SIZE, Math.random() * SIZE, radius, () => {
    pen.rotate(turn)
    pen.scale(1, flat)
    pen.fillStyle = fill
    pen.fillRect(-radius, -radius, radius * 2, radius * 2)
  })
}

const drawBlade = (pen: CanvasRenderingContext2D, color: string) => {
  const [lean, length] = [(Math.random() - 0.5) * 5, 4 + Math.random() * 5]
  repeated(pen, Math.random() * SIZE, Math.random() * SIZE, length, () => {
    pen.strokeStyle = `${color}90`
    pen.beginPath()
    pen.moveTo(0, 0)
    pen.quadraticCurveTo(0, -length / 2, lean, -length)
    pen.stroke()
  })
}

const paint = ({ base, specks, joints, blades }: Look) => {
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const pen = canvas.getContext('2d')!
  pen.fillStyle = base
  pen.fillRect(0, 0, SIZE, SIZE)
  for (let i = 0; i < PATCHES; i++) drawPatch(pen, specks[i % specks.length]!)
  if (blades) for (let i = 0; i < BLADES; i++) drawBlade(pen, blades[i % blades.length]!)
  if (!joints) return canvas
  const step = joints.every * PIXELS_PER_CELL
  pen.fillStyle = joints.color
  for (let at = 0, row = 0; at < SIZE; at += step, row++) {
    pen.fillRect(0, at, SIZE, 2)
    if (!joints.staggered) pen.fillRect(at, 0, 2, SIZE)
    else for (let x = (row % 4) * PIXELS_PER_CELL; x < SIZE; x += PIXELS_PER_CELL * 4) pen.fillRect(x, at, 2, step)
  }
  return canvas
}

const textures = new Map<SurfaceKind, THREE.Texture>()

const textureOf = (kind: SurfaceKind) => {
  const known = textures.get(kind)
  if (known) return known
  const texture = new THREE.CanvasTexture(paint(LOOKS[kind]))
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.setScalar(1 / CELLS)
  texture.anisotropy = 4
  textures.set(kind, texture)
  return texture
}

const NOISE = `
  float scatter(vec2 cell) {
    vec3 mixed = fract(vec3(cell.xyx) * 0.1031);
    mixed += dot(mixed, mixed.yzx + 33.33);
    return fract((mixed.x + mixed.y) * mixed.z);
  }
  float noise(vec2 at) {
    vec2 cell = floor(at);
    vec2 t = fract(at);
    t = t * t * (3.0 - 2.0 * t);
    return mix(mix(scatter(cell), scatter(cell + vec2(1.0, 0.0)), t.x), mix(scatter(cell + vec2(0.0, 1.0)), scatter(cell + 1.0), t.x), t.y);
  }`

interface Shading {
  // One for each distinct code.
  key: string
  uniforms?: Record<string, THREE.IUniform>
  declarations?: string
  // Changes `diffuseColor`, knowing `at`, the place on the plan in cells, its y negative.
  body: string
}

export const shaded = (material: THREE.MeshLambertMaterial, { key, uniforms = {}, declarations = '', body }: Shading) => {
  material.customProgramCacheKey = () => key
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${NOISE}\n${declarations}`).replace(
      '#include <map_fragment>',
      `#include <map_fragment>
        vec2 at = vMapUv * ${CELLS}.0;
        // Wide patches, which hide that the texture repeats.
        diffuseColor.rgb *= 0.86 + 0.18 * noise(at * 0.23) + 0.1 * noise(at * 0.71 + 40.0);
        ${body}`,
    )
  }
  return material
}

export const surfaceMaterial = (kind: SurfaceKind) =>
  shaded(new THREE.MeshLambertMaterial({ map: textureOf(kind) }), { key: 'surface', body: '' })
