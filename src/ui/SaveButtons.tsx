import type { Play, PlayState } from '../game/play'
import { texts } from '../i18n/texts'

export const SaveButtons = ({ play, canLoad }: { play: Play } & Pick<PlayState, 'canLoad'>) => (
  <div className="view-buttons">
    <button aria-label={texts.save} onClick={() => play.save()}>
      💾
    </button>
    <button aria-label={texts.load} disabled={!canLoad} onClick={() => play.load()}>
      ↩️
    </button>
  </div>
)
