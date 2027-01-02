import { useState } from 'react'
import { CATALOG, GROUPS, MODEL_NAMES } from '../shared/mission/catalog'
import { TreeBranch } from './TreeBranch'

interface Props {
  models: string[]
  value: string | null
  onChange: (model: string) => void
}

export const ModelBranches = ({ models, value, onChange }: Props) => {
  const [search, setSearch] = useState('')
  return (
    <>
      <li>
        <input placeholder="Search a model" value={search} onChange={(event) => setSearch(event.target.value)} />
      </li>
      {GROUPS.map((group) => {
        const names = models.filter((name) => CATALOG.get(name)!.group === group && name.includes(search))
        if (!names.length) return null
        return (
          <TreeBranch key={group} id={`models.${group}`} label={group} initiallyOpen={false} forced={!!search}>
            {names.map((name) => (
              <li key={name}>
                <button
                  className={name === value ? 'on' : ''}
                  title={MODEL_NAMES[name] && `${MODEL_NAMES[name].fr} · ${MODEL_NAMES[name].en}`}
                  onClick={() => onChange(name)}
                >
                  {name}
                </button>
              </li>
            ))}
          </TreeBranch>
        )
      })}
    </>
  )
}
