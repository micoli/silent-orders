import { Document, type Material, NodeIO, TextureInfo } from '@gltf-transform/core'
import { move, type Part, type Vec3, weld } from './mesh.ts'
import type { Palette } from './palette.ts'

const unit = ([x, y, z]: Vec3): Vec3 => {
  const length = Math.hypot(x, y, z) || 1
  return [x / length, y / length, z / length]
}

// Its length is twice the area of the face.
const newellNormal = (points: readonly Vec3[]): Vec3 => {
  const sum: [number, number, number] = [0, 0, 0]
  points.forEach(([x, y, z], i) => {
    const [nx, ny, nz] = points[(i + 1) % points.length]!
    sum[0] += (y - ny) * (z + nz)
    sum[1] += (z - nz) * (x + nx)
    sum[2] += (x - nx) * (y + ny)
  })
  return sum
}

// The mean of the faces around each vertex, the largest counting most.
const vertexNormals = ({ vertices, faces }: Part): Vec3[] => {
  const sums = vertices.map((): [number, number, number] => [0, 0, 0])
  for (const face of faces) {
    const [x, y, z] = newellNormal(face.map((i) => vertices[i]!))
    for (const i of face) {
      const sum = sums[i]!
      sum[0] += x
      sum[1] += y
      sum[2] += z
    }
  }
  return sums.map(unit)
}

// The models are built Z up with the front on -Y; glTF is Y up with the front on +Z.
const toYUp = ([x, y, z]: Vec3): Vec3 => [x, z, -y]

// Flat shading, unless the part is smooth: every face gets the face normal and the UV of its palette cell, so vertices are only shared by coplanar faces of one colour.
const flatten = (parts: readonly Part[], palette: Palette<string>) => {
  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const known = new Map<string, number>()
  const vertex = (position: Vec3, normal: Vec3, uv: readonly [number, number]) => {
    const key = [...position, ...normal, ...uv].map((value) => Math.round(value * 1e5) + 0).join()
    const found = known.get(key)
    if (found !== undefined) return found
    positions.push(...position)
    normals.push(...normal)
    uvs.push(...uv)
    known.set(key, positions.length / 3 - 1)
    return positions.length / 3 - 1
  }
  parts.map(weld).forEach((part) => {
    const { vertices, faces, color, smooth } = part
    const uv = palette.uv(color)
    const rounded = smooth ? vertexNormals(part) : null
    faces.forEach((face) => {
      const points = face.map((i) => vertices[i]!)
      const flat = unit(newellNormal(points))
      const corners = face.map((i) => vertex(toYUp(vertices[i]!), toYUp(rounded?.[i] ?? flat), uv))
      for (let i = 1; i < corners.length - 1; i++) indices.push(corners[0]!, corners[i]!, corners[i + 1]!)
    })
  })
  return { positions, normals, uvs, indices }
}

const nearest = (material: Material) =>
  [material.getBaseColorTextureInfo(), material.getMetallicRoughnessTextureInfo(), material.getEmissiveTextureInfo()].forEach((info) =>
    info?.setMagFilter(TextureInfo.MagFilter.NEAREST!).setMinFilter(TextureInfo.MinFilter.NEAREST_MIPMAP_NEAREST!),
  )

export const writeGlb = async (path: string, name: string, parts: readonly Part[], palette: Palette<string>) => {
  const document = new Document()
  const buffer = document.createBuffer()
  const textures = palette.textures()
  const texture = (suffix: string, png: Uint8Array) => document.createTexture(`${name}_${suffix}`).setImage(png).setMimeType('image/png')
  const material = document
    .createMaterial(`M_${name}`)
    .setDoubleSided(true)
    .setBaseColorTexture(texture('BaseColor', textures.baseColor))
    .setMetallicRoughnessTexture(texture('MetallicRoughness', textures.metallicRoughness))
  if (textures.emissive) material.setEmissiveTexture(texture('Emission', textures.emissive)).setEmissiveFactor([1, 1, 1])
  nearest(material)

  const accessor = (
    type: 'VEC2' | 'VEC3' | 'SCALAR',
    array: Float32Array<ArrayBuffer> | Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>,
  ) => document.createAccessor().setType(type).setArray(array).setBuffer(buffer)
  let triangles = 0
  const node = (nodeName: string, nodeParts: readonly Part[]) => {
    const created = document.createNode(nodeName)
    const { positions, normals, uvs, indices } = flatten(nodeParts, palette)
    if (indices.length === 0) return created
    triangles += indices.length / 3
    const primitive = document
      .createPrimitive()
      .setAttribute('POSITION', accessor('VEC3', new Float32Array(positions)))
      .setAttribute('NORMAL', accessor('VEC3', new Float32Array(normals)))
      .setAttribute('TEXCOORD_0', accessor('VEC2', new Float32Array(uvs)))
      .setIndices(accessor('SCALAR', positions.length / 3 > 0xffff ? new Uint32Array(indices) : new Uint16Array(indices)))
      .setMaterial(material)
    return created.setMesh(document.createMesh(nodeName).addPrimitive(primitive))
  }

  const root = node(
    name,
    parts.filter((part) => !part.node),
  )
  const animated = Map.groupBy(
    parts.filter((part) => part.node),
    (part) => JSON.stringify(part.node),
  )
  const joints = [...animated.values()].map((group) => {
    const { name: nodeName, pivot, parent } = group[0]!.node!
    const [x, y, z] = pivot
    const own = group.map((part) => move(part, -x, -y, -z))
    return { nodeName, pivot, parent, made: node(nodeName, own) }
  })
  for (const { pivot, parent, made } of joints) {
    const holder = joints.find(({ nodeName }) => nodeName === parent)
    const [px, py, pz] = holder?.pivot ?? [0, 0, 0]
    const [x, y, z] = pivot
    made.setTranslation(toYUp([x - px, y - py, z - pz]) as [number, number, number])
    ;(holder?.made ?? root).addChild(made)
  }
  document.createScene('Scene').addChild(root)
  await new NodeIO().write(path, document)
  return triangles
}
