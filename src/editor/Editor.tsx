import { useEffect, useMemo, useState } from 'react'
import { missionProblems } from '../shared/mission/check'
import { compile } from '../shared/mission/compile'
import { type MissionJson, missionSchema } from '../shared/mission/schema'
import { passersAt } from '../shared/world/crowd'
import { listMissions, loadMission, type MissionEntry, saveMission, shareDraft } from './api'
import { itemsFor, modelsFor, vehiclesFor } from './availability'
import { addLevel, type Copied, copy, move, paste, remove, replace } from './edits'
import { elementAt, type Selection } from './elements'
import { Inspector } from './Inspector'
import { MapCanvas } from './MapCanvas'
import { MissionFields } from './MissionFields'
import { MissionTree } from './MissionTree'
import { Preview3D } from './Preview3D'
import { Problems } from './Problems'
import { SidePanel } from './SidePanel'
import { Timeline } from './Timeline'
import { Toolbar } from './Toolbar'
import { ToolOptions } from './ToolOptions'
import { ToolTree } from './ToolTree'
import { TryPanel } from './TryPanel'
import { drawn, isOffered, type Options, type Outcome, placed, surfacesFor, TOOLS, type Tool } from './tools'
import { useDraft } from './useDraft'
import { useKeys } from './useKeys'
import { PATROL_SECONDS, usePatrols } from './usePatrols'

const FIRST = 'training-yard'

const compiled = (json: ReturnType<typeof useDraft>['json']) => {
  try {
    return json && compile(missionSchema.parse(json))
  } catch {
    return null
  }
}

const problemsIn = (json: ReturnType<typeof useDraft>['json']): string[] => {
  const parsed = missionSchema.safeParse(json)
  return parsed.success ? missionProblems(parsed.data) : parsed.error.issues.map(({ path, message }) => `${path.join('.')}: ${message}`)
}

// The era may have changed since a model or a surface was chosen.
const offered = (json: MissionJson, options: Options): Options => {
  const models = modelsFor(json.era)
  const items = itemsFor(json.era)
  const vehicles = vehiclesFor(json.era)
  return {
    ...options,
    surface: surfacesFor(json).includes(options.surface) ? options.surface : 'road',
    model: models.includes(options.model) ? options.model : 'crate',
    item: items.includes(options.item) ? options.item : items[0]!,
    vehicle: vehicles.includes(options.vehicle) ? options.vehicle : (vehicles[0] ?? options.vehicle),
  }
}

export const Editor = () => {
  const draft = useDraft()
  const { json, load, change } = draft
  const [missions, setMissions] = useState<MissionEntry[]>([])
  const [level, setLevel] = useState(0)
  const [chosen, setTool] = useState<Tool>('select')
  const [options, setOptions] = useState<Options>({
    model: 'crate',
    turn: 0,
    surface: 'road',
    guard: 'patroller',
    vehicle: 'jeep',
    item: 'documents',
  })
  const [selections, setSelections] = useState<Selection[]>([])
  const [copied, setCopied] = useState<Copied[]>([])
  const [step, setStep] = useState(0.5)
  const [previewed, setPreviewed] = useState(false)
  const [trying, setTrying] = useState(false)
  const [message, setMessage] = useState('')
  const mission = useMemo(() => compiled(json), [json])
  const problems = useMemo(() => problemsIn(json), [json])
  const patrols = usePatrols(mission, level)
  // The mission may have changed since a tool was chosen.
  const tool = json && !isOffered(chosen, json) ? 'select' : chosen
  const drawing = json ? offered(json, options) : options

  const report = (work: Promise<unknown>, done = '') =>
    work.then(
      () => setMessage(done),
      (error) => setMessage(String(error)),
    )
  const open = (id: string) =>
    report(
      loadMission(id).then((mission) => {
        load(mission)
        setLevel(0)
        setSelections([])
      }),
    )
  useEffect(() => {
    void open(FIRST)
    void listMissions().then(setMissions)
  }, [])

  const choose = (next: Tool) => {
    if (json && !isOffered(next, json)) return
    setTool(next)
    if (next !== 'select') setSelections([])
  }
  const keep = (outcome: Outcome | null) => {
    if (!outcome) return
    change(outcome.json)
    setSelections(outcome.selection ? [outcome.selection] : [])
  }
  const save = () => {
    if (!json) return
    void report(
      saveMission(json).then(async () => {
        draft.markSaved()
        setMissions(await listMissions())
      }),
      'Saved',
    )
  }
  const turn = () => {
    if (tool === 'furniture') return setOptions({ ...options, turn: (options.turn + 1) % 4 })
    const [only] = selections
    if (!json || only?.list !== 'furniture') return
    const piece = elementAt(json, level, only)
    change(replace(json, level, only, { ...piece, turn: (piece.turn + 1) % 4 }))
  }
  const erase = () => {
    if (!json) return
    change(remove(json, level, selections))
    setSelections([])
  }
  const pasteAll = () => {
    if (!json || !copied.length) return
    const pasted = paste(json, level, copied)
    change(pasted.json)
    setSelections(pasted.selections)
    setCopied(copy(pasted.json, level, pasted.selections))
  }
  useKeys({
    ...Object.fromEntries(Object.entries(TOOLS).map(([name, { key }]) => [key, () => choose(name as Tool)])),
    escape: () => {
      setSelections([])
      if (!selections.length) setTool('select')
    },
    delete: erase,
    backspace: erase,
    ' ': turn,
    'mod+z': draft.undo,
    'mod+shift+z': draft.redo,
    'mod+y': draft.redo,
    'mod+s': save,
    'mod+c': () => json && setCopied(copy(json, level, selections)),
    'mod+v': pasteAll,
  })

  if (!json) return <p>{message || 'Loading…'}</p>
  const [only] = selections
  const element = only && selections.length === 1 ? elementAt(json, level, only) : undefined
  return (
    <div className="editor">
      <Toolbar
        json={json}
        dirty={draft.dirty}
        canUndo={draft.canUndo}
        canRedo={draft.canRedo}
        level={level}
        step={step}
        previewed={previewed}
        onImport={(data) => report(Promise.resolve().then(() => load(missionSchema.parse(data))))}
        onSave={save}
        onUndo={draft.undo}
        onRedo={draft.redo}
        onLevel={(next) => {
          setLevel(next)
          setSelections([])
        }}
        onAddLevel={() => change(addLevel(json))}
        onStep={setStep}
        onPreview={() => setPreviewed(!previewed)}
        onTry={() => report(shareDraft(json).then(() => setTrying(true)))}
      />
      <SidePanel id="maps" side="left" title="Maps" initialWidth={200}>
        <MissionTree
          missions={missions}
          current={json.id}
          onOpen={(id) => (!draft.dirty || confirm('Drop the unsaved changes?')) && open(id)}
        />
      </SidePanel>
      <SidePanel id="tools" side="left" title="Tools" initialWidth={200}>
        <ToolTree
          json={json}
          tool={tool}
          model={drawing.model}
          onTool={choose}
          onModel={(model) => {
            setOptions({ ...drawing, model })
            if (tool !== 'destroy') choose('furniture')
          }}
        />
      </SidePanel>
      <main>
        {previewed && mission ? (
          <Preview3D mission={mission} viewed={level} />
        ) : (
          <MapCanvas
            json={json}
            mission={mission}
            level={level}
            selections={selections}
            guards={patrols.guards}
            passers={mission ? passersAt(mission, patrols.time) : []}
            heat={patrols.heat}
            tool={tool}
            step={step}
            onSelect={setSelections}
            onMove={(dx, dy, part, continuing) => change(move(json, level, selections, dx, dy, part), continuing)}
            onDraw={(a, b) => keep(drawn(json, level, tool, a, b, drawing))}
            onPlace={(at) => keep(placed(json, level, tool, at, drawing, only ?? null))}
          />
        )}
      </main>
      <SidePanel id="edit" side="right" title="Edit" initialWidth={300}>
        {message && <p className="hint">{message}</p>}
        <ToolOptions json={json} tool={tool} options={drawing} onChange={setOptions} />
        {element && (
          <Inspector
            json={json}
            selection={only!}
            element={element}
            onChange={(next) => change(replace(json, level, only!, next))}
            onRemove={erase}
          />
        )}
        {selections.length > 1 && <p>{selections.length} elements selected</p>}
        {!selections.length && tool === 'select' && <MissionFields json={json} onChange={change} />}
        <Problems problems={problems} />
      </SidePanel>
      <Timeline
        time={patrols.time}
        length={PATROL_SECONDS}
        playing={patrols.playing}
        heatShown={patrols.heatShown}
        onTime={patrols.setTime}
        onPlaying={patrols.setPlaying}
        onHeat={patrols.setHeatShown}
      />
      {trying && <TryPanel onClose={() => setTrying(false)} />}
    </div>
  )
}
