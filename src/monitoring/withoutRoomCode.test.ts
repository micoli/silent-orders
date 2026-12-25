import { expect, it } from 'vitest'
import { withoutRoomCode } from './withoutRoomCode'

it('hides the code of a room wherever it is', () => {
  const event = { request: { url: 'https://x.io/?tabs&room=ABCDE#top' }, breadcrumbs: [{ data: { to: '/?room=ABCDE&tabs' } }], level: 1 }
  expect(withoutRoomCode(event)).toEqual({
    request: { url: 'https://x.io/?tabs&room=hidden#top' },
    breadcrumbs: [{ data: { to: '/?room=hidden&tabs' } }],
    level: 1,
  })
})

it('goes through a value that contains itself', () => {
  const event: Record<string, unknown> = { url: '/?room=ABCDE' }
  event.self = event
  expect(withoutRoomCode(event).url).toBe('/?room=hidden')
})
