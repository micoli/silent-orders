import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { PLAN_COLOURS } from '../game/planColours'
import type { Play, PlayState } from '../game/play'
import { texts } from '../i18n/texts'
import type { ObjectiveJson } from '../shared/mission/schema'
import { Icon } from './Icon'
import { PlanStep } from './PlanStep'
import { PlanTools } from './PlanTools'
import { planGrid } from './planGrid'
import { useSpecialistNames } from './useSpecialistNames'

interface Props {
  play: Play
  state: PlayState
  objectives: ObjectiveJson[]
}

const NAME_COLUMN = 1
const place = (row: number, column: number): CSSProperties => ({ gridRow: row + 1, gridColumn: column + NAME_COLUMN + 1 })

export const PlanPanel = ({ play, state, objectives }: Props) => {
  const { plan, planning, team, selected, selection } = state
  const names = useSpecialistNames()
  // On a phone, whether the steps of the others are shown too.
  const [unfolded, setUnfolded] = useState(false)
  const grid = useRef<HTMLDivElement>(null)
  useEffect(() => {
    grid.current?.querySelector('.awaited')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [plan.items.length, selected])
  const steps = plan.items.flatMap((item) => ('rendezvous' in item ? [] : [item]))
  const rows = team
    .map((member, index) => ({ ...member, index }))
    .filter(({ kind }) => planning || steps.some((step) => step.kind === kind))
  const kinds = rows.map(({ kind }) => kind)
  const { cells, bars, ends } = planGrid(plan.items, kinds)
  return (
    <section className={`plan ${planning ? 'editing' : ''} ${unfolded ? 'unfolded' : ''}`} aria-label={texts.planTitle}>
      {plan.failed && (
        <p className="plan-failed" role="alert">
          {texts.stepFailed(names[plan.failed.kind], plan.failed.number)}
        </p>
      )}
      {plan.finished && (
        <p className="plan-finished" role="status">
          {texts.planFinished}
        </p>
      )}
      <div className="plan-grid" ref={grid}>
        {rows.map(({ kind, index, mine }, row) => {
          const isSelected = selection.includes(index)
          const look = `${isSelected ? 'on' : ''} ${mine ? '' : 'theirs'}`
          const colour = { '--who': PLAN_COLOURS[kind] } as CSSProperties
          return [
            <button
              key={kind}
              className={`plan-who ${look}`}
              style={{ ...place(row, -1), ...colour }}
              aria-pressed={isSelected}
              onClick={() => play.select(index)}
            >
              {names[kind]}
            </button>,
            ...steps
              .filter((step) => step.kind === kind)
              .map((step, i) => (
                <PlanStep
                  key={step.id}
                  step={step}
                  number={i + 1}
                  name={names[kind]}
                  objectives={objectives}
                  era={play.mission.era}
                  chosen={plan.chosen === step.id}
                  className={look}
                  style={{ ...place(row, cells.find(({ id }) => id === step.id)!.column), ...colour }}
                  onChoose={() => play.chooseItem(step.id)}
                />
              )),
            planning && mine && (
              <button
                key={`${kind} next`}
                className={`plan-next ${look} ${index === selected && plan.chosen === null ? 'awaited' : ''}`}
                style={{ ...place(row, ends[kind]!), ...colour }}
                aria-label={texts.nextStep(names[kind])}
                title={texts.nextStep(names[kind])}
                onClick={() => play.extendPlan(index)}
              >
                +
              </button>
            ),
          ]
        })}
        {bars.map(({ id, column }) => (
          <button
            key={id}
            className={`plan-bar ${plan.chosen === id ? 'chosen' : ''}`}
            style={{ gridRow: '1 / -1', gridColumn: column + NAME_COLUMN + 1, '--rows': rows.length } as CSSProperties}
            aria-label={texts.rendezvous}
            title={texts.rendezvous}
            aria-pressed={plan.chosen === id}
            onClick={() => play.chooseItem(id)}
          />
        ))}
      </div>
      {planning && <p className="hint">{plan.chosen === null ? texts.planHint : texts.insertHint}</p>}
      <div className="plan-foot">
        {rows.length > 1 && (
          <button className="plan-fold" aria-expanded={unfolded} aria-label={texts.showTeamPlan} onClick={() => setUnfolded(!unfolded)}>
            <Icon name={unfolded ? 'down' : 'up'} />
          </button>
        )}
        <PlanTools play={play} state={state} />
      </div>
    </section>
  )
}
