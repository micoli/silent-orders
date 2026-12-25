import type { Play } from '../game/play'
import { texts } from '../i18n/texts'
import { ToolButton } from './ToolButton'

interface Props {
  play: Play
  empty: boolean
  onBrowse: () => void
}

export const SaveButtons = ({ play, empty, onBrowse }: Props) => (
  <div className="tools">
    <ToolButton icon="save" label={texts.save} onUse={() => play.save()} />
    <ToolButton icon="load" label={texts.saves} disabled={empty} onUse={onBrowse} />
  </div>
)
