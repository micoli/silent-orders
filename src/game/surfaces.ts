import * as THREE from 'three'
import type { SurfaceKind } from '../shared/mission/schema'

interface Look {
  base: string
  specks: string[]
  // Draws joints every so many cells.
  joints?: { every: number; color: string; staggered?: boolean }
}

const LOOKS: Record<SurfaceKind, Look> = {
  grass: { base: '#6f8353', specks: ['#647849', '#7a8e5d', '#5f7446'] },
  dirt: { base: '#8a7355', specks: ['#7d684c', '#96805f'] },
  sand: { base: '#cdb888', specks: ['#c1ab7a', '#d8c597'] },
  snow: { base: '#dfe7ec', specks: ['#d3dde4', '#eaf1f5'] },
  road: { base: '#5c5e60', specks: ['#545658', '#666869'] },
  concrete: { base: '#a19d93', specks: ['#98948a', '#aaa69c'], joints: { every: 2, color: '#8b877d' } },
  wood: { base: '#a67c4e', specks: ['#9c7347', '#b08656'], joints: { every: 0.5, color: '#855f39', staggered: true } },
  tile: { base: '#c4c7c1', specks: ['#bcbfb9', '#ccd0ca'], joints: { every: 1, color: '#9ea29c' } },
  carpet: { base: '#7d3f3c', specks: ['#743834', '#874744'] },
  metal: { base: '#7e858c', specks: ['#777e85', '#878e95'], joints: { every: 1, color: '#626970' } },
  water: { base: '#3d6f8c', specks: ['#4a7f9c', '#36657f'] },
}
const CELLS = 4
const PIXELS_PER_CELL = 48
const SIZE = CELLS * PIXELS_PER_CELL

const paint = ({ base, specks, joints }: Look) => {
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const pen = canvas.getContext('2d')!
  pen.fillStyle = base
  pen.fillRect(0, 0, SIZE, SIZE)
  for (let i = 0; i < 700; i++) {
    pen.fillStyle = specks[i % specks.length]!
    const size = 2 + Math.random() * 5
    pen.fillRect(Math.random() * SIZE, Math.random() * SIZE, size, size)
  }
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

export const surfaceMaterial = (kind: SurfaceKind) => new THREE.MeshLambertMaterial({ map: textureOf(kind) })
