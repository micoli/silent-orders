import { expect, test } from 'vitest'
import { parseInlineMarkdown } from './inlineMarkdown'

test('bold, italic and code are read, the rest stays as it is', () => {
  expect(parseInlineMarkdown('A **new** *fast* `F5` 5 * 3')).toEqual([
    { kind: 'text', text: 'A ' },
    { kind: 'strong', text: 'new' },
    { kind: 'text', text: ' ' },
    { kind: 'em', text: 'fast' },
    { kind: 'text', text: ' ' },
    { kind: 'code', text: 'F5' },
    { kind: 'text', text: ' 5 * 3' },
  ])
})
