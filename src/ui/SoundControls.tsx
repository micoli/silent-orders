import { texts } from '../i18n/texts'
import { CHANNELS, TALKERS } from '../sound/settings'
import { LocalizedChoice } from './LocalizedChoice'
import { MuteButton } from './MuteButton'
import { TalkChoice } from './TalkChoice'
import { VolumeSlider } from './VolumeSlider'

export const SoundControls = () => (
  <div className="sound-controls">
    <details>
      <summary>{texts.sound}</summary>
      {CHANNELS.map((channel) => (
        <VolumeSlider key={channel} channel={channel} />
      ))}
      {TALKERS.map((talker) => (
        <TalkChoice key={talker} talker={talker} />
      ))}
      <LocalizedChoice />
    </details>
    <MuteButton />
  </div>
)
