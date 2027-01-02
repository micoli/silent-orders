import type { Play } from '../game/play'
import { writeProgress } from '../game/progressFile'
import { downloadText } from './downloadText'

export const exportGame = (play: Play): void => {
  const game = play.exportGame()
  if (!game) return
  const stamp = new Date().toISOString().slice(0, 19).replaceAll(':', '-')
  downloadText(`${play.json.id}-${stamp}.json`, writeProgress(game))
}
