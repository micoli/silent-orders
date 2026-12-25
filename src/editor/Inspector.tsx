import { CATALOG } from '../shared/mission/catalog'
import { GUARDS, LINKS, SPECIALISTS, SURFACES } from '../shared/mission/schema'
import { Choice } from './Choice'
import type { Element, Selection } from './elements'
import { NumberField } from './NumberField'
import { ObjectiveFields } from './ObjectiveFields'
import { PatrolFields } from './PatrolFields'
import { ShapeFields } from './ShapeFields'
import { SuppliesFields } from './SuppliesFields'
import { TextField } from './TextField'

interface Props {
  selection: Selection
  element: Element
  onChange: (element: Element) => void
  onRemove: () => void
}

export const Inspector = ({ selection: { list, index }, element, onChange, onRemove }: Props) => {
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
      {list === 'rooms' && <Choice label="Floor" value={element.floor} values={SURFACES} onChange={(floor) => set({ floor })} />}
      {list === 'surfaces' && <Choice label="Kind" value={element.kind} values={SURFACES} onChange={(kind) => set({ kind })} />}
      {list === 'furniture' && (
        <Choice label="Model" value={element.model} values={[...CATALOG.keys()].sort()} onChange={(model) => set({ model })} />
      )}
      {list === 'furniture' && (
        <NumberField label="Quarter turns" step={1} value={element.turn} onChange={(turn = 0) => set({ turn: (turn + 4) % 4 })} />
      )}
      {list === 'links' && <Choice label="Kind" value={element.kind} values={LINKS} onChange={(kind) => set({ kind })} />}
      {list === 'team' && (
        <Choice label="Specialist" value={element.specialist} values={SPECIALISTS} onChange={(specialist) => set({ specialist })} />
      )}
      {list === 'team' && <SuppliesFields supplies={element.supplies} onChange={(supplies) => set({ supplies })} />}
      {list === 'objectives' && <ObjectiveFields objective={element} onChange={onChange} />}
      {list === 'reinforcements' && <NumberField label="Count" step={1} value={element.count} onChange={(count = 1) => set({ count })} />}
      {['furniture', 'alarms', 'team', 'reinforcements'].includes(list) && (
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
      {list !== 'extraction' && <button onClick={onRemove}>Delete</button>}
    </section>
  )
}
