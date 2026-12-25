import { useState } from 'react'
import { renameSpecialist, SPECIALIST_NAME_LENGTH } from '../game/specialistNames'
import { texts } from '../i18n/texts'
import type { MissionJson, SpecialistKind } from '../shared/mission/schema'
import { Face } from './Face'
import { Icon } from './Icon'
import { RenameForm } from './RenameForm'
import { useSpecialistNames } from './useSpecialistNames'

export const Squad = ({ team, era }: Pick<MissionJson, 'team' | 'era'>) => {
  const names = useSpecialistNames()
  const [renaming, setRenaming] = useState<SpecialistKind | null>(null)
  return (
    <div>
      <ul className="squad" aria-label={texts.teamTitle}>
        {team.map(({ specialist }) => (
          <li key={specialist}>
            <button
              aria-label={texts.renameSpecialist(names[specialist])}
              aria-expanded={renaming === specialist}
              onClick={() => setRenaming(renaming === specialist ? null : specialist)}
            >
              <Face kind={specialist} era={era} />
              <span className="badge">
                <Icon name="rename" />
              </span>
              <span className="name">{names[specialist]}</span>
              {names[specialist] !== texts.specialists[specialist] && <small>{texts.specialists[specialist]}</small>}
            </button>
          </li>
        ))}
      </ul>
      {!renaming && <p className="rename-hint">{texts.renameHint}</p>}
      {renaming && (
        <RenameForm
          key={renaming}
          label={texts.specialistNameLabel(texts.specialists[renaming])}
          name={names[renaming]}
          maxLength={SPECIALIST_NAME_LENGTH}
          placeholder={texts.specialists[renaming]}
          onCancel={() => setRenaming(null)}
          onRename={(name) => {
            renameSpecialist(renaming, name)
            setRenaming(null)
          }}
        />
      )}
    </div>
  )
}
