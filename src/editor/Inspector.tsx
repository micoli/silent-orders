import { GUARDS, type MissionJson, SPECIALISTS } from '../shared/mission/schema'
import { modelsFor, vehiclesFor } from './availability'
import { CheckBox } from './CheckBox'
import { Choice } from './Choice'
import { CrewFields } from './CrewFields'
import type { Element, Selection } from './elements'
import { NumberField } from './NumberField'
import { ObjectiveFields } from './ObjectiveFields'
import { PatrolFields } from './PatrolFields'
import { ShapeFields } from './ShapeFields'
import { SuppliesFields } from './SuppliesFields'
import { TextField } from './TextField'
import { floorsFor, linksFor, surfacesFor } from './tools'
import { WardFields } from './WardFields'

interface Props {
  json: MissionJson
  selection: Selection
  element: Element
  onChange: (element: Element) => void
  onRemove: () => void
}

export const Inspector = ({ json, selection: { list, index }, element, onChange, onRemove }: Props) => {
  const set = (changes: object) => onChange({ ...element, ...changes })
  const spot = list === 'team' ? 'start' : list === 'reinforcements' ? 'entry' : null
  const place = spot ? element[spot] : element
  const setPlace = (changes: object) => (spot ? set({ [spot]: { ...place, ...changes } }) : set(changes))
  return (
    <section>
      <h3>
        {list} {index + 1}
      </h3>
      {list === 'rooms' && <TextField label="Name" value={element.name} onChange={(name) => set({ name })} />}
      {list === 'rooms' && <Choice label="Floor" value={element.floor} values={floorsFor(json)} onChange={(floor) => set({ floor })} />}
      {list === 'surfaces' && <Choice label="Kind" value={element.kind} values={surfacesFor(json)} onChange={(kind) => set({ kind })} />}
      {list === 'furniture' && (
        <Choice
          label="Model"
          value={element.model}
          values={[...new Set([...modelsFor(json.era), element.model])].sort()}
          onChange={(model) => set({ model })}
        />
      )}
      {list === 'furniture' && (
        <NumberField label="Quarter turns" step={1} value={element.turn} onChange={(turn = 0) => set({ turn: (turn + 4) % 4 })} />
      )}
      {list === 'doors' && (
        <CheckBox label="Locked" checked={!!element.locked} onChange={(locked) => set({ locked: locked || undefined })} />
      )}
      {list === 'links' && <Choice label="Kind" value={element.kind} values={linksFor(json)} onChange={(kind) => set({ kind })} />}
      {list === 'team' && (
        <Choice label="Specialist" value={element.specialist} values={SPECIALISTS} onChange={(specialist) => set({ specialist })} />
      )}
      {list === 'team' && <SuppliesFields era={json.era} supplies={element.supplies} onChange={(supplies) => set({ supplies })} />}
      {list === 'objectives' && <ObjectiveFields era={json.era} objective={element} onChange={onChange} />}
      {list === 'wards' && <WardFields group={element} onChange={onChange} />}
      {list === 'reinforcements' && <NumberField label="Count" step={1} value={element.count} onChange={(count = 1) => set({ count })} />}
      {['furniture', 'alarms', 'airStations', 'cameras', 'team', 'reinforcements'].includes(list) && (
        <>
          <NumberField label="X" value={place.x} onChange={(x = 0) => setPlace({ x })} />
          <NumberField label="Y" value={place.y} onChange={(y = 0) => setPlace({ y })} />
        </>
      )}
      {['rooms', 'surfaces', 'extraction', 'restricted'].includes(list) && (
        <ShapeFields shape={element.shape} onChange={(shape) => set({ shape })} />
      )}
      {list === 'floors' && <ShapeFields shape={element} onChange={onChange} />}
      {list === 'guards' && (
        <>
          <Choice label="Kind" value={element.kind} values={GUARDS} onChange={(kind) => set({ kind })} />
          <NumberField label="Followers" step={1} value={element.followers} onChange={(followers = 0) => set({ followers })} />
          <PatrolFields patrol={element.patrol} onChange={(patrol) => set({ patrol })} />
        </>
      )}
      {list === 'crowds' && (
        <>
          <NumberField label="Members" step={1} value={element.members} onChange={(members = 1) => set({ members })} />
          <NumberField label="Gap" value={element.gap} onChange={(gap = 1) => set({ gap })} />
          <PatrolFields patrol={element.route} onChange={(route) => set({ route })} />
        </>
      )}
      {list === 'cameras' && (
        <>
          <NumberField label="Facing (°)" step={15} value={element.facing} onChange={(facing = 0) => set({ facing })} />
          <NumberField label="Sweep (°)" step={15} value={element.sweep} onChange={(sweep = 0) => set({ sweep })} />
        </>
      )}
      {list === 'vehicles' && (
        <>
          <Choice
            label="Model"
            value={element.model}
            values={[...new Set([...vehiclesFor(json.era), element.model])]}
            onChange={(model) => set({ model })}
          />
          <CrewFields model={element.model} crew={element.crew} onChange={(crew) => set({ crew })} />
          <CheckBox label="Convoy" checked={element.convoy ?? false} onChange={(convoy) => set({ convoy: convoy || undefined })} />
        </>
      )}
      {(list === 'vehicles' || list === 'drones') && <PatrolFields patrol={element.patrol} onChange={(patrol) => set({ patrol })} />}
      {list !== 'extraction' && <button onClick={onRemove}>Delete</button>}
    </section>
  )
}
