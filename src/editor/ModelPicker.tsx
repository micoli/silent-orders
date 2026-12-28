import { useState } from 'react'
import { MODEL_NAMES, type Model } from '../shared/mission/catalog'

interface Props {
  groups: readonly Model['group'][]
  catalog: ReadonlyMap<string, Model>
  value: string
  onChange: (model: string) => void
}

export const ModelPicker = ({ groups, catalog, value, onChange }: Props) => {
  const [search, setSearch] = useState('')
  return (
    <div className="models">
      <input placeholder="Search a model" value={search} onChange={(event) => setSearch(event.target.value)} />
      {groups.map((group) => {
        const names = [...catalog].filter(([name, model]) => model.group === group && name.includes(search)).map(([name]) => name)
        if (!names.length) return null
        return (
          <div key={group}>
            <h4>{group}</h4>
            {names.map((name) => (
              <button
                key={name}
                className={name === value ? 'on' : ''}
                title={MODEL_NAMES[name] && `${MODEL_NAMES[name].fr} · ${MODEL_NAMES[name].en}`}
                onClick={() => onChange(name)}
              >
                {name}
              </button>
            ))}
          </div>
        )
      })}
    </div>
  )
}
