import { texts } from '../i18n/texts'
import { missionById, variantOf } from '../shared/mission/missions'
import { baseIdOf } from '../shared/mission/variant'

interface Props {
  chosen: string
  onChoose: (mission: string) => void
}

export const VariantSwitch = ({ chosen, onChoose }: Props) => {
  const variant = variantOf(chosen)
  if (!variant) return null
  const versions = [
    { id: missionById(baseIdOf(chosen))!.id, label: texts.original },
    { id: variant.id, label: texts.evolved },
  ]
  return (
    <fieldset className="versions">
      <legend>{texts.version}</legend>
      {versions.map(({ id, label }) => (
        <button key={id} type="button" aria-pressed={id === chosen} className={id === chosen ? 'chosen' : ''} onClick={() => onChoose(id)}>
          {label}
        </button>
      ))}
    </fieldset>
  )
}
