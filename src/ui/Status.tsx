import type { PlayState } from '../game/play'
import { texts } from '../i18n/texts'

export const Status = ({ alarm, sealed }: Pick<PlayState, 'alarm' | 'sealed'>) => {
  if (alarm) return <p className="status alarm">{texts.alarm}</p>
  if (sealed) return <p className="status sealed">{texts.sealed}</p>
  return <p className="status">{texts.objective}</p>
}
