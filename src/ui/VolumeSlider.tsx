import { texts } from '../i18n/texts'
import type { Channel } from '../sound/catalog'
import { changeSettings } from '../sound/settings'
import { useSoundSettings } from './useSoundSettings'

export const VolumeSlider = ({ channel }: { channel: Channel }) => {
  const { muted, volumes } = useSoundSettings()
  return (
    <label className="volume">
      <span>{texts.volumes[channel]}</span>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        disabled={muted}
        value={Math.round(volumes[channel] * 100)}
        onChange={(event) => changeSettings({ volumes: { ...volumes, [channel]: Number(event.target.value) / 100 } })}
      />
    </label>
  )
}
