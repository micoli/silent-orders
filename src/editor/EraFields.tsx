import { FACTIONS, type MissionJson } from '../shared/mission/schema'
import { VACUUM } from '../shared/world/rules'
import { CheckBox } from './CheckBox'
import { Choice } from './Choice'
import { withAirless } from './edits'
import { NumberField } from './NumberField'

interface Props {
  json: MissionJson
  onChange: (json: MissionJson) => void
}

export const EraFields = ({ json, onChange }: Props) => (
  <>
    <Choice label="Faction" value={json.faction ?? 'alliance'} values={FACTIONS} onChange={(faction) => onChange({ ...json, faction })} />
    <CheckBox label="Airless" checked={!!json.airless} onChange={(airless) => onChange(withAirless(json, airless))} />
    {json.airless && (
      <NumberField label={`Air supply, s (${VACUUM.supply})`} step={5} value={json.air} onChange={(air) => onChange({ ...json, air })} />
    )}
  </>
)
