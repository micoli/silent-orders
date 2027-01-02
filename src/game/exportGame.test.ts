import { describe, expect, it } from 'vitest'
import { compile } from '../shared/mission/compile'
import { missionById } from '../shared/mission/missions'
import { LocalDriver } from './localDriver'
import { readProgress, writeProgress } from './progressFile'

describe('exportGame', () => {
  it('gives a file which restores the game as it stands', () => {
    const driver = new LocalDriver(compile(missionById('valkyrie')!))
    driver.advance(2)

    const file = readProgress(writeProgress(driver.exportGame()))!

    expect(Object.keys(file)).toEqual(['saves/valkyrie'])
    const { tree } = JSON.parse(file['saves/valkyrie']!)
    expect(tree.saves).toHaveLength(1)
    expect(tree.current).toBe(tree.saves[0].id)
    expect(tree.saves[0].state).toEqual(JSON.parse(JSON.stringify(driver.world.save())))
    expect(driver.saves.saves).toHaveLength(0)
  })
})
