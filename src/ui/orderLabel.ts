import type { PlayState } from '../game/play'
import { texts } from '../i18n/texts'

export const orderLabel = ({ step, reading, crawling }: NonNullable<PlayState['lesson']>): string => {
  if (!step) return ''
  const { command } = step
  if (command.do === 'walk') return texts.walk
  if (command.do === 'drop') return texts.drop
  if (command.do === 'wait') return texts.wait
  // Once given, the order has already changed the posture.
  if (command.do === 'crawl') return crawling === reading ? texts.standUp : texts.crawl
  return texts.confirm[command.do] ?? texts.abilities[command.do]
}
