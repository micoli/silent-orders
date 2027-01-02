import { describe, expect, it } from 'vitest'
import { compile } from '../shared/mission/compile'
import { missionById } from '../shared/mission/missions'
import { ambienceOf } from './ambience'
import { roomFor } from './crowd'
import { GuardTalkPace, REPEAT_GAP, SHOUT_GAP, TALK_GAP } from './guardTalkPace'
import { REPLY_GAP, ReplyPace } from './replies'
import { readSettings } from './settings'

const heardIn = (mission: string) => ambienceOf(compile(missionById(mission)!))

describe('ambience', () => {
  it('follows the setting of a mission', () => {
    expect(heardIn('orchard')).toEqual({ calls: ['bird', 'cow', 'sheep'], wind: false })
    expect(heardIn('castle')).toEqual({ calls: ['owl'], wind: false })
    expect(heardIn('container-port').calls).toContain('car')
    expect(heardIn('desert-depot')).toEqual({ calls: [], wind: true })
  })

  it.each(['burma-bridge', 'burma-line'])('has no cattle in the jungle of %s', (mission) => {
    expect(heardIn(mission).calls).toEqual(['bird'])
  })

  it('has no distant cars in 2350', () => {
    expect(ambienceOf({ era: '2350', ground: 'concrete', light: 'day', levels: [] }).calls).toEqual([])
  })
})

describe('a crowd of sounds', () => {
  const playing = [3, 9, 6].map((distance, id) => ({ id, distance }))

  it('loses the furthest one, which may be the new one', () => {
    expect(roomFor(playing, 5, 4)).toBeUndefined()
    expect(roomFor(playing, 5, 3)?.id).toBe(1)
    expect(roomFor(playing, 12, 3)).toBeNull()
  })
})

describe('replies', () => {
  it('are spaced out, unless they are pressing', () => {
    const pace = new ReplyPace()
    expect(pace.allows('accept', 0, 'all')).toBe(true)
    expect(pace.allows('select', REPLY_GAP.all - 1, 'all')).toBe(false)
    expect(pace.allows('refuse', REPLY_GAP.all - 1, 'all')).toBe(true)
    expect(pace.allows('accept', REPLY_GAP.all, 'all')).toBe(false)
    expect(pace.allows('accept', 2 * REPLY_GAP.all, 'all')).toBe(true)
  })

  it('are rarer from a quiet team, and never come from a silent one', () => {
    const pace = new ReplyPace()
    expect(pace.allows('accept', 0, 'little')).toBe(true)
    expect(pace.allows('accept', REPLY_GAP.little - 1, 'little')).toBe(false)
    expect(pace.allows('refuse', REPLY_GAP.little - 1, 'little')).toBe(true)
    expect(pace.allows('refuse', 1000, 'none')).toBe(false)
  })
})

describe('the guards', () => {
  it('speak one at a time, and do not repeat themselves', () => {
    const pace = new GuardTalkPace()
    expect(pace.allows(1, 'puzzled', 0, 'all')).toBe(true)
    expect(pace.allows(2, 'puzzled', TALK_GAP - 1, 'all')).toBe(false)
    expect(pace.allows(1, 'shout', SHOUT_GAP, 'all')).toBe(true)
    expect(pace.allows(1, 'puzzled', REPEAT_GAP - 1, 'all')).toBe(false)
    expect(pace.allows(1, 'puzzled', REPEAT_GAP, 'all')).toBe(true)
  })

  it('keep their small talk to themselves when quiet, and everything when silent', () => {
    const pace = new GuardTalkPace()
    expect(pace.allows(1, 'chatter', 0, 'little')).toBe(false)
    expect(pace.allows(1, 'shout', 0, 'none')).toBe(false)
    expect(pace.allows(1, 'shout', 0, 'little')).toBe(true)
  })
})

describe('kept settings', () => {
  it('are ignored where they make no sense', () => {
    expect(readSettings('{"muted":true,"volumes":{"voices":0.2,"effects":7},"talk":{"guards":"none","team":"loud"}}')).toEqual({
      muted: true,
      volumes: { effects: 0.8, voices: 0.2, ambience: 0.6 },
      talk: { guards: 'none', team: 'little' },
      localized: true,
    })
    expect(readSettings('{"localized":false}').localized).toBe(false)
    expect(readSettings('oops').muted).toBe(false)
    expect(readSettings('null').muted).toBe(false)
  })
})
