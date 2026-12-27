import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { filesToKeep, workerFor } from './serviceWorker.ts'

let dir: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'united-freedom-shadows-'))
  mkdirSync(join(dir, 'models'))
  mkdirSync(join(dir, 'sounds/narration'), { recursive: true })
  for (const file of ['index.html', 'models/van.glb', 'sounds/narration/bank.mp3', 'version.json', 'sw.js'])
    writeFileSync(join(dir, file), file)
})
afterEach(() => rmSync(dir, { recursive: true }))

test('every file is kept but the narrations, the version online and the worker itself', () => {
  expect(filesToKeep(dir)).toEqual(['index.html', 'models/van.glb'])
})

test('the worker changes with the content of a file whose name stays the same', () => {
  const before = workerFor(dir, 'dev')
  expect(workerFor(dir, 'dev')).toBe(before)
  writeFileSync(join(dir, 'models/van.glb'), 'another van')
  expect(workerFor(dir, 'dev')).not.toBe(before)
})

test('no placeholder is left', () => {
  expect(workerFor(dir, 'dev')).not.toMatch(/__[A-Z]+__/)
})
