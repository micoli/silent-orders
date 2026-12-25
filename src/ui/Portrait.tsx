import { texts } from '../i18n/texts'
import type { SpecialistKind } from '../shared/mission/schema'

const ICONS: Record<SpecialistKind, string> = {
  infiltrator: '🥷',
  marksman: '🎯',
  sapper: '🧨',
  diver: '🤿',
  spy: '🕵️',
  technician: '🔧',
}

interface Props {
  kind: SpecialistKind
  level: number
  selected: boolean
  onSelect: () => void
}

export const Portrait = ({ kind, level, selected, onSelect }: Props) => (
  <button className={selected ? 'portrait on' : 'portrait'} aria-pressed={selected} onClick={onSelect}>
    <span className="icon">{ICONS[kind]}</span>
    {texts.specialists[kind]}
    <small>{texts.level(level)}</small>
  </button>
)
