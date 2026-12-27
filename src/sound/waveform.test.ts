import { describe, expect, it } from 'vitest'
import { peaksOf } from './waveform'

describe('the peaks of a waveform', () => {
  it('keeps the highest sample of each slice, relative to the loudest', () => {
    expect(peaksOf(new Float32Array([0.25, -0.5, 0, 0.125]), 2)).toEqual([1, 0.25])
  })

  it('covers every sample when the slices are uneven', () => {
    expect(peaksOf(new Float32Array([0, 0, 0, 0, 0.5]), 2)).toEqual([0, 1])
  })

  it('stays flat in silence', () => {
    expect(peaksOf(new Float32Array(4), 2)).toEqual([0, 0])
  })
})
