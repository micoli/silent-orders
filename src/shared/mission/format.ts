import type { MissionJson } from './schema'

const isEmpty = (value: unknown) => value === undefined || (Array.isArray(value) && !value.length)

const inline = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(inline).join(', ')}]`
  if (typeof value !== 'object' || value === null) return JSON.stringify(value)
  const fields = Object.entries(value).filter(([, each]) => !isEmpty(each))
  return fields.length ? `{ ${fields.map(([key, each]) => `${JSON.stringify(key)}: ${inline(each)}`).join(', ')} }` : '{}'
}

const list = (values: unknown[], indent: string) => `[\n${values.map((value) => `${indent}  ${inline(value)}`).join(',\n')}\n${indent}]`

const fieldsOf = (value: object, indent: string): string =>
  Object.entries(value)
    .filter(([, each]) => !isEmpty(each))
    .map(([key, each]) => {
      const text = key === 'levels' ? levels(each) : Array.isArray(each) ? list(each, indent) : inline(each)
      return `${indent}${JSON.stringify(key)}: ${text}`
    })
    .join(',\n')

const levels = (values: object[]) => {
  const each = values.map((level) => (Object.values(level).every(isEmpty) ? '    {}' : `    {\n${fieldsOf(level, '      ')}\n    }`))
  return `[\n${each.join(',\n')}\n  ]`
}

// One element per line, so that a change to a mission reads well in a diff.
export const formatMission = (mission: MissionJson): string => `{\n${fieldsOf(mission, '  ')}\n}\n`
