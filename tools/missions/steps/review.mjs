import { readdirSync } from 'node:fs'
import { repetitionsOf } from '../compare.ts'
import { filesOf, isDraft, MISSIONS, readJson, STATS } from '../game.mjs'
import { scoreOf } from '../score.mjs'

const NEAR_AIM = 15

const placeOf = (mission, missions, stats) => {
  const score = scoreOf(mission, stats[mission.id])
  return 1 + missions.filter((each) => each.id !== mission.id && stats[each.id]?.order !== 0 && stats[each.id] && scoreOf(each, stats[each.id]) < score).length // biome-ignore format: a count
}

// What is dull or repeated in a mission, and the rank it would get. `aim` is the rank wanted.
export const reviewMission = (game, id, aim) => {
  const missions = readdirSync(MISSIONS).map((file) => game.missionSchema.parse(readJson(`${MISSIONS}/${file}`)))
  const mission = isDraft(id) ? game.missionSchema.parse(readJson(filesOf(id).mission)) : missions.find((each) => each.id === id)
  const stats = readJson(STATS)
  const place = stats[id] ? placeOf(mission, missions, stats) : null
  const isOff = aim !== undefined && place !== null && Math.abs(place - aim) > NEAR_AIM
  return {
    place,
    remarks: [
      ...game.weaknessesOf(mission, readJson(filesOf(id).walkthrough)),
      ...repetitionsOf(mission, missions),
      ...(isOff ? [`it ranks about ${place}, ${place > aim ? 'harder' : 'easier'} than the ${aim} wanted`] : []),
    ],
  }
}
