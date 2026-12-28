import type { Play, PlayState } from '../game/play'
import { language, texts } from '../i18n/texts'
import { Icon } from './Icon'
import { abilityIcon } from './iconPaths'
import { orderLabel } from './orderLabel'
import { ToolButton } from './ToolButton'
import { useSpecialistNames } from './useSpecialistNames'

interface Props {
  play: Play
  lesson: NonNullable<PlayState['lesson']>
  paused: boolean
  onLeave: () => void
}

export const LessonCard = ({ play, lesson, paused, onLeave }: Props) => {
  const { step, number, count, reading, hurried } = lesson
  const names = useSpecialistNames()
  return (
    <aside className="lesson paper" aria-label={texts.lesson}>
      <p className="reference">
        {texts.lesson} · {number}/{count}
        {hurried && <b>{texts.hurried}</b>}
      </p>
      {step && (
        <h2 className={reading ? 'coming' : ''}>
          <span className="disc">
            <Icon name={abilityIcon(step.command.do, play.mission.era)} />
          </span>
          <span>
            <small>{names[step.who]}</small>
            {orderLabel(lesson)}
          </span>
        </h2>
      )}
      <p className="why" aria-live="polite">
        {step ? step.text[language] : texts.lessonStart}
      </p>
      <div className="lesson-tools">
        <ToolButton
          icon={paused ? 'play' : 'pause'}
          label={paused ? texts.resume : texts.paused}
          onUse={() => (paused ? play.resume() : play.pause())}
        />
        <ToolButton icon="launch" label={texts.nextOrder} onUse={() => play.skip()} />
        <button className="leave" onClick={onLeave}>
          {texts.yourTurn}
        </button>
      </div>
    </aside>
  )
}
