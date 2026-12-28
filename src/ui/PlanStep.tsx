import type { CSSProperties } from 'react'
import type { PlanState } from '../game/play'
import { language, texts } from '../i18n/texts'
import type { ObjectiveJson } from '../shared/mission/schema'
import { Icon } from './Icon'
import { useSpecialistNames } from './useSpecialistNames'

type ShownStep = Exclude<PlanState['items'][number], { rendezvous: true }>

interface Props {
  step: ShownStep
  number: number
  // Whose step it is.
  name: string
  objectives: ObjectiveJson[]
  chosen: boolean
  className: string
  style: CSSProperties
  onChoose: () => void
}

const actionOf = ({ action, running }: ShownStep): string => {
  if (action === 'walk') return running ? texts.run : texts.walk
  if (action === 'crawl' || action === 'drop') return texts[action]
  return texts.abilities[action]
}

export const PlanStep = ({ step, number, name, objectives, chosen, className, style, onChoose }: Props) => {
  const names = useSpecialistNames()
  const { action, on, state, wrong } = step
  const targetOf = () => {
    if (!on) return ''
    if ('teammate' in on) return names[on.teammate]
    if ('objective' in on) return objectives[on.objective]!.name[language]
    if ('station' in on) return texts.targets.station
    if ('panel' in on) return texts.targets.panel
    return 'alarm' in on ? texts.targets.alarm : 'lock' in on ? texts.targets.lock : texts.targets.guard
  }
  const target = targetOf()
  const label = `${actionOf(step)} ${target}`.trim()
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
      <Icon name={action} />
      <span>
        {actionOf(step)}
        {target && <small>{target}</small>}
      </span>
    </button>
  )
}
