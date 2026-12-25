import { texts } from '../i18n/texts'
import { changeSettings } from '../sound/settings'
import { ToolButton } from './ToolButton'
import { useSoundSettings } from './useSoundSettings'

export const MuteButton = () => {
  const { muted } = useSoundSettings()
  return <ToolButton icon={muted ? 'muted' : 'sound'} label={texts.mute} on={muted} onUse={() => changeSettings({ muted: !muted })} />
}
