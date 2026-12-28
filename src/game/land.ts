import * as THREE from 'three'
import type { Point } from '../shared/geometry/polygon'
import type { Mission } from '../shared/mission/compile'
import type { SurfaceKind } from '../shared/mission/schema'
import { shaded, surfaceMaterial } from './surfaces'

// How far the land goes on around the map, where nobody goes.
export const MARGIN = 16
// How bright that land is, so that the edge of the map stays clear.
const OUTSIDE = 0.45

interface Edge {
  // How far the drawn edge strays from the real one, in cells.
  stray: number
  // The higher, the sharper the corners.
  corner: number
  feather: number
}

const LOOSE: Edge = { stray: 0.32, corner: 2.5, feather: 0.12 }
const EDGES: Partial<Record<SurfaceKind, Edge>> = {
  grass: LOOSE,
  dirt: LOOSE,
  sand: LOOSE,
  regolith: LOOSE,
  snow: LOOSE,
  // People stop at the real edge, hence so close to it.
  water: { stray: 0.1, corner: 8, feather: 0.06 },
}
const SHARP: Edge = { stray: 0, corner: 40, feather: 0.01 }

export const isLoose = (kind: SurfaceKind) => kind in EDGES

const touches = ({ x, y }: Point, { width, height }: Mission) => x <= 0 || y <= 0 || x >= width || y >= height

export const reachesBorder = (points: Point[], mission: Mission) => points.some((point) => touches(point, mission))

const pushed = (at: number, size: number) => (at <= 0 ? -MARGIN : at >= size ? size + MARGIN : at)

// What reaches the border of the map goes on past it.
export const extended = (points: Point[], { width, height }: Mission): Point[] =>
  points.map(({ x, y }) => ({ x: pushed(x, width), y: pushed(y, height) }))

const outlineShader = (corners: number) => `
  uniform vec2 outline[${corners}];
  uniform vec3 edge;
  float coverage(vec2 at) {
    float nearest = 1e9;
    float sum = 0.0;
    bool inside = false;
    for (int i = 0; i < ${corners}; i++) {
      vec2 a = outline[i];
      vec2 b = outline[(i + 1) % ${corners}];
      vec2 along = b - a;
      float gap = length(at - a - along * clamp(dot(at - a, along) / dot(along, along), 0.0, 1.0));
      nearest = min(nearest, gap);
      sum += exp(-edge.y * gap);
      if ((a.y > at.y) != (b.y > at.y) && at.x < along.x * (at.y - a.y) / along.y + a.x) inside = !inside;
    }
    // Blends the nearest edges, which rounds the corners.
    float depth = inside ? max(0.0, -log(max(sum, 1e-30)) / edge.y) : -nearest;
    float stray = edge.x * (1.4 * noise(at * 1.1) + 0.6 * noise(at * 3.7) - 1.0);
    float feather = max(edge.z, fwidth(depth));
    return smoothstep(-feather, feather, depth + stray);
  }`

// The ground of the map and past its border, where it darkens then fades out.
export const landMaterial = (kind: SurfaceKind, { width, height }: Mission, outline?: Point[]): THREE.Material => {
  const material = surfaceMaterial(kind)
  material.transparent = true
  material.depthWrite = false
  const { stray, corner, feather } = EDGES[kind] ?? SHARP
  const uniforms = {
    size: { value: new THREE.Vector2(width, height) },
    ...(outline && {
      outline: { value: outline.map(({ x, y }) => new THREE.Vector2(x, -y)) },
      edge: { value: new THREE.Vector3(stray, corner, feather) },
    }),
  }
  return shaded(material, {
    key: `land-${outline?.length ?? 0}`,
    uniforms,
    declarations: `uniform vec2 size;${outline ? outlineShader(outline.length) : ''}`,
    body: `
      float outside = length(max(abs(at - vec2(size.x, -size.y) * 0.5) - size * 0.5, 0.0));
      diffuseColor.rgb *= mix(1.0, ${OUTSIDE}, smoothstep(0.0, 2.5, outside));
      diffuseColor.a *= pow(max(0.0, 1.0 - outside / ${MARGIN}.0), 1.6);
      ${outline ? 'diffuseColor.a *= coverage(at);' : ''}`,
  })
}
