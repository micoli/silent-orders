import type { Play, PlayState } from '../game/play'
import { texts } from '../i18n/texts'
import { ToolButton } from './ToolButton'

export const SaveButtons = ({ play, canLoad }: { play: Play } & Pick<PlayState, 'canLoad'>) => (
  <div className="tools">
    <ToolButton icon="save" label={texts.save} onUse={() => play.save()} />
    <ToolButton icon="load" label={texts.load} disabled={!canLoad} onUse={() => play.load()} />
  </div>
)
