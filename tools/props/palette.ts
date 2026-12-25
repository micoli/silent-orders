import { encodePng } from './png.ts'

// [name, hex, metallic, roughness, emission strength]
export type Swatch<Name extends string> = readonly [Name, string, number, number, number?]

export interface PaletteTextures {
  baseColor: Uint8Array
  metallicRoughness: Uint8Array
  emissive: Uint8Array | undefined
}

const MAX_COLUMNS = 8
const CELL = 16

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
const byte = (c: number) => Math.round(Math.min(1, Math.max(0, c)) * 255)

export class Palette<Name extends string> {
  private readonly swatches: readonly Swatch<Name>[]
  private readonly columns: number
  private readonly rows: number

  constructor(swatches: readonly Swatch<Name>[]) {
    this.swatches = swatches
    this.columns = Math.max(1, Math.min(MAX_COLUMNS, swatches.length))
    this.rows = Math.ceil(swatches.length / this.columns)
  }

  index(name: Name): number {
    return this.swatches.findIndex(([swatch]) => swatch === name)
  }

  uv(index: number): [number, number] {
    const [row, column] = [Math.floor(index / this.columns), index % this.columns]
    return [(column + 0.5) / this.columns, (row + 0.5) / this.rows]
  }

  textures(): PaletteTextures {
    const glowing = this.swatches.some(([, , , , emission = 0]) => emission > 0)
    return {
      baseColor: this.paint((hex) => [...channels(hex).map(byte), 255]),
      metallicRoughness: this.paint((_, metallic, roughness) => [255, byte(roughness), byte(metallic), 255]),
      emissive: glowing ? this.paint((hex, _, __, emission = 0) => [...channels(hex).map((c) => byte(c * emission)), 255]) : undefined,
    }
  }

  private paint(pixel: (hex: string, metallic: number, roughness: number, emission?: number) => number[]): Uint8Array {
    const width = this.columns * CELL
    const rgba = new Uint8Array(width * this.rows * CELL * 4)
    this.swatches.forEach(([, hex, metallic, roughness, emission], index) => {
      const [row, column] = [Math.floor(index / this.columns), index % this.columns]
      const color = pixel(hex, metallic, roughness, emission)
      for (let y = row * CELL; y < (row + 1) * CELL; y++)
        for (let x = column * CELL; x < (column + 1) * CELL; x++) rgba.set(color, (y * width + x) * 4)
    })
    return encodePng(width, this.rows * CELL, rgba)
  }
}
