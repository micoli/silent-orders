import { CATALOG, GROUPS, ITEMS } from '../shared/mission/catalog'
import { GUARDS, type MissionJson } from '../shared/mission/schema'
import { VEHICLES } from '../shared/mission/vehicles'
import { Choice } from './Choice'
import { ModelPicker } from './ModelPicker'
import { type Options, surfacesFor, type Tool } from './tools'

interface Props {
  json: MissionJson
  tool: Tool
  options: Options
  onChange: (options: Options) => void
}

const HINTS: Partial<Record<Tool, string>> = {
  select: 'Drag to move, drag a white square to reshape, drag on empty ground or hold Shift to select several.',
  door: 'Drag along a wall or a fence.',
  ladder: 'Drag from the bottom, on this level, to the top, on the level above.',
  stairs: 'Drag from the bottom, on this level, to the top, on the level above.',
  climb: 'For the infiltrator only. Drag from the bottom, on this level, to the top, on the level above.',
  restricted: 'Where only an officer’s uniform is allowed.',
  destroy: 'A target the sapper destroys with a charge.',
  guard: 'Click for a new guard, then click again for each stop of the patrol. Escape ends it.',
  camera: 'Click where it hangs, beside a wall and not on it. Not in 1943.',
  vehicle: 'Click for a new vehicle, then for each stop. It drives straight and needs room to turn. Escape ends it.',
  airlock: 'Drag from one side of a hull to the other, on the same level. One person at a time goes through.',
  panel: 'Drag along the outer wall of a room: the sapper’s charge opens it to the vacuum.',
  airStation: 'Click where the air supplies are refilled.',
  crowd: 'Click for a new crowd of passers-by, then for each stop of its route. Its second stop is placed for you. Escape ends it.',
  drone: 'Click for a new drone, then for each stop. It flies straight over the walls. Only in the 2020s and 2350.',
}

export const ToolOptions = ({ json, tool, options, onChange }: Props) => (
  <section>
    {HINTS[tool] && <p className="hint">{HINTS[tool]}</p>}
    {tool === 'surface' && (
      <Choice
        label="Surface"
        value={options.surface}
        values={surfacesFor(json)}
        onChange={(surface) => onChange({ ...options, surface })}
      />
    )}
    {tool === 'guard' && (
      <Choice label="Kind" value={options.guard} values={GUARDS} onChange={(guard) => onChange({ ...options, guard })} />
    )}
    {tool === 'vehicle' && (
      <Choice
        label="Model"
        value={options.vehicle}
        values={Object.keys(VEHICLES)}
        onChange={(vehicle) => onChange({ ...options, vehicle })}
      />
    )}
    {tool === 'take' && <Choice label="Item" value={options.item} values={ITEMS} onChange={(item) => onChange({ ...options, item })} />}
    {(tool === 'furniture' || tool === 'destroy') && (
      <ModelPicker groups={GROUPS} catalog={CATALOG} value={options.model} onChange={(model) => onChange({ ...options, model })} />
    )}
  </section>
)
