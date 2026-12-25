import { CATALOG, GROUPS, ITEMS } from '../shared/mission/catalog'
import { GUARDS, SURFACES } from '../shared/mission/schema'
import { Choice } from './Choice'
import { ModelPicker } from './ModelPicker'
import type { Options, Tool } from './tools'

interface Props {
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
}

export const ToolOptions = ({ tool, options, onChange }: Props) => (
  <section>
    {HINTS[tool] && <p className="hint">{HINTS[tool]}</p>}
    {tool === 'surface' && (
      <Choice label="Surface" value={options.surface} values={SURFACES} onChange={(surface) => onChange({ ...options, surface })} />
    )}
    {tool === 'guard' && (
      <Choice label="Kind" value={options.guard} values={GUARDS} onChange={(guard) => onChange({ ...options, guard })} />
    )}
    {tool === 'take' && <Choice label="Item" value={options.item} values={ITEMS} onChange={(item) => onChange({ ...options, item })} />}
    {(tool === 'furniture' || tool === 'destroy') && (
      <ModelPicker groups={GROUPS} catalog={CATALOG} value={options.model} onChange={(model) => onChange({ ...options, model })} />
    )}
  </section>
)
