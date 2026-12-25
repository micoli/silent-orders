import { texts } from '../i18n/texts'
import { changeSettings, TALK_LEVELS, type Talker } from '../sound/settings'
import { useSoundSettings } from './useSoundSettings'

export const TalkChoice = ({ talker }: { talker: Talker }) => {
  const { muted, talk } = useSoundSettings()
  return (
    <div className="talk" role="radiogroup" aria-label={texts.talkers[talker]}>
      <span>{texts.talkers[talker]}</span>
      {TALK_LEVELS.map((level) => (
        <label key={level}>
          <input
            type="radio"
            name={`talk-${talker}`}
            disabled={muted}
            checked={talk[talker] === level}
            onChange={() => changeSettings({ talk: { ...talk, [talker]: level } })}
          />
          <span>{texts.talkLevels[level]}</span>
        </label>
      ))}
    </div>
  )
}
