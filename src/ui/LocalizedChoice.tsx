import { texts } from '../i18n/texts'
import { changeSettings } from '../sound/settings'
import { useSoundSettings } from './useSoundSettings'

export const LocalizedChoice = () => {
  const { muted, localized } = useSoundSettings()
  return (
    <label className="localized">
      <input type="checkbox" disabled={muted} checked={localized} onChange={() => changeSettings({ localized: !localized })} />
      <span>{texts.localizedSounds}</span>
    </label>
  )
}
