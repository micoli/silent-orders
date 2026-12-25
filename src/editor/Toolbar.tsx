import type { MissionJson } from '../shared/mission/schema'
import { ImportButton } from './ImportButton'

interface Props {
  json: MissionJson
  missions: string[]
  dirty: boolean
  canUndo: boolean
  canRedo: boolean
  level: number
  step: number
  previewed: boolean
  onOpen: (id: string) => void
  onImport: (json: unknown) => void
  onSave: () => void
  onUndo: () => void
  onRedo: () => void
  onLevel: (level: number) => void
  onAddLevel: () => void
  onStep: (step: number) => void
  onPreview: () => void
  onTry: () => void
}

export const Toolbar = (props: Props) => {
  const { json, missions, dirty, canUndo, canRedo, level, step, previewed } = props
  return (
    <header>
      <select value={missions.includes(json.id) ? json.id : ''} onChange={(event) => props.onOpen(event.target.value)}>
        <option value="" disabled>
          {json.id} (new)
        </option>
        {missions.map((id) => (
          <option key={id}>{id}</option>
        ))}
      </select>
      <ImportButton onImport={props.onImport} />
      <button disabled={!dirty} onClick={props.onSave}>
        Save
      </button>
      <button disabled={!canUndo} onClick={props.onUndo}>
        Undo
      </button>
      <button disabled={!canRedo} onClick={props.onRedo}>
        Redo
      </button>
      <span className="levels">
        {json.levels.map((_, i) => (
          <button key={i} className={i === level ? 'on' : ''} onClick={() => props.onLevel(i)}>
            {i ? `Level ${i}` : 'Ground'}
          </button>
        ))}
        {json.levels.length < 3 && <button onClick={props.onAddLevel}>+ Level</button>}
      </span>
      <select value={step} onChange={(event) => props.onStep(Number(event.target.value))} aria-label="Grid">
        {[1, 0.5, 0.25, 0.1].map((each) => (
          <option key={each} value={each}>
            Snap {each}
          </option>
        ))}
      </select>
      <button className={previewed ? 'on' : ''} onClick={props.onPreview}>
        3D
      </button>
      <button className="go" onClick={props.onTry}>
        Play
      </button>
    </header>
  )
}
