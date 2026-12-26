import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { fileOf, replyOf, SOUNDS } from './catalog'

const PUBLIC = `${import.meta.dirname}/../../public`

describe('the catalogue of sounds', () => {
  const listed = [...SOUNDS].flatMap(([name, { variants }]) => Array.from({ length: variants }, (_, i) => fileOf(name, i + 1)))

  it('lists the committed files, no more and no less', () => {
    const files = ['effects', 'voices'].flatMap((dir) => readdirSync(`${PUBLIC}/sounds/${dir}`).map((file) => `sounds/${dir}/${file}`))
    expect(listed.toSorted()).toEqual(files.toSorted())
  })

  it('whispers only what can be whispered', () => {
    expect(replyOf('spy', 'accept', true)).toBe('spy-accept-low')
    expect(replyOf('spy', 'hurt', true)).toBe('spy-hurt')
    expect(replyOf('diver', 'accept', false)).toBe('diver-accept')
  })
})
