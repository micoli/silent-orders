// Tells what is dull or repeated in missions, without playing them.
//   npm run missions:review -- bank museum     only these, all missions without a name
import { readdirSync } from 'node:fs'
import { loadGame, MISSIONS } from './game.mjs'
import { reviewMission } from './steps/review.mjs'

const asked = process.argv.slice(2)
const ids = asked.length ? asked : readdirSync(MISSIONS).map((file) => file.replace('.json', ''))
const { game, close } = await loadGame()
for (const id of ids) {
  const { place, remarks } = reviewMission(game, id)
  console.log(
    [`${id}: rank about ${place ?? '?'}${remarks.length ? '' : ', nothing to say'}`, ...remarks.map((each) => `    ${each}`)].join('\n'),
  )
}
await close()
