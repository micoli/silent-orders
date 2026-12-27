import type { ShotSubject } from '../game/intro'
import type { Play } from '../game/play'
import { language, texts } from '../i18n/texts'
import { IntroCaption } from './IntroCaption'
import { useIntroKeys } from './useIntroKeys'
import { useIntroVoice } from './useIntroVoice'

export const IntroOverlay = ({ play, subject }: { play: Play; subject: ShotSubject }) => {
  useIntroKeys(play)
  const { json } = play
  useIntroVoice(json.id)
  return (
    <section className="intro" aria-label={json.name[language]}>
      <button className="intro-next" aria-label={texts.nextShot} onClick={() => play.nextShot()} />
      <div className="intro-caption" key={JSON.stringify(subject)} aria-live="polite">
        <IntroCaption subject={subject} json={json} />
      </div>
      <button className="intro-skip" onClick={() => play.skipIntro()}>
        {texts.skipIntro}
      </button>
    </section>
  )
}
