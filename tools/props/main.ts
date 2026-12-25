import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { writeGlb } from './glb.ts'
import { palette } from './kit.ts'
import { triangleCount } from './mesh.ts'
import { MODELS } from './models.ts'

const TRIANGLE_BUDGET = 2000
const outDir = resolve(import.meta.dirname, '../../public/models')
const names = process.argv.slice(2)

const unknown = names.filter((name) => !(name in MODELS))
if (unknown.length) {
  console.error(`unknown models: ${unknown.join(', ')}`)
  process.exit(1)
}

mkdirSync(outDir, { recursive: true })
for (const [name, make] of Object.entries(MODELS)) {
  if (names.length && !names.includes(name)) continue
  const parts = make()
  const triangles = await writeGlb(resolve(outDir, `${name}.glb`), name, parts, palette)
  if (triangleCount(parts) > TRIANGLE_BUDGET) console.log(`${name}: ${triangles} triangles, over budget`)
}
console.log(`${names.length || Object.keys(MODELS).length} models in ${outDir}`)
