import { expect, it } from 'vitest'
import { definitionSchema } from './definition'

const files = import.meta.glob('./definitions/*.json', { eager: true, import: 'default' })

it.each(Object.entries(files))('%s follows the format', (path, file) => {
  const { success, error, data } = definitionSchema.safeParse(file)
  expect(success, error?.message).toBe(true)
  expect(path).toBe(`./definitions/${data?.id}.json`)
})
