import type { CSSProperties } from 'react'
import type { PlanState } from '../game/play'
import { abilityName, language, texts } from '../i18n/texts'
import type { MissionJson, ObjectiveJson } from '../shared/mission/schema'
import { Icon } from './Icon'
import { abilityIcon } from './iconPaths'
import { useSpecialistNames } from './useSpecialistNames'

type ShownStep = Exclude<PlanState['items'][number], { rendezvous: true }>

interface Props {
  step: ShownStep
  number: number
  // Whose step it is.
  name: string
  objectives: ObjectiveJson[]
  era: MissionJson['era']
  chosen: boolean
  className: string
  style: CSSProperties
  onChoose: () => void
}

const actionOf = ({ action, running }: ShownStep, era: MissionJson['era']): string => {
  if (action === 'walk') return running ? texts.run : texts.walk
  if (action === 'crawl' || action === 'drop' || action === 'wait') return texts[action]
  return abilityName(action, era)
}

export const PlanStep = ({ step, number, name, objectives, era, chosen, className, style, onChoose }: Props) => {
  const names = useSpecialistNames()
  const { action, on, state, wrong } = step
  const targetOf = () => {
    if (!on) return ''
    if ('teammate' in on) return names[on.teammate]
    if ('objective' in on) return objectives[on.objective]!.name[language]
    if ('station' in on) return texts.targets.station
    if ('ward' in on) return texts.targets.ward
    if ('panel' in on) return texts.targets.panel
    if ('airlock' in on) return texts.targets.airlock
    // Only a camera is hacked among those who watch.
    if ('guard' in on && action === 'hack') return texts.targets.camera
    return 'alarm' in on ? texts.targets.alarm : 'lock' in on ? texts.targets.lock : texts.targets.guard
  }
  const target = targetOf()
  const label = `${actionOf(step, era)} ${target}`.trim()
  return (
    <button
      className={`plan-step ${className} ${state} ${wrong ? 'wrong' : ''} ${chosen ? 'chosen' : ''}`}
      style={style}
      aria-pressed={chosen}
      aria-label={texts.stepLabel(name, number, label)}
      title={label}
      onClick={onChoose}
    >
      <b>{state === 'done' ? '✓' : number}</b>
      <Icon name={abilityIcon(action, era)} />
      <span>
        {actionOf(step, era)}
        {target && <small>{target}</small>}
      </span>
    </button>
  )
}
