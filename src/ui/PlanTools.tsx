import type { Play, PlayState } from '../game/play'
import { texts } from '../i18n/texts'
import { PlanTool } from './PlanTool'

// What can be done with the plan, or with the item chosen in it.
export const PlanTools = ({ play, state }: { play: Play; state: PlayState }) => {
  const { plan, planning, team } = state
  const chosen = plan.items.find(({ id }) => id === plan.chosen)
  const step = chosen && !('rendezvous' in chosen) ? chosen : null
  const isMine = (kind: string) => team.some((member) => member.kind === kind && member.mine)
  const editable = !!step && step.state === 'ready' && isMine(step.kind)
  const removable = editable || (!!chosen && !step)
  const canMeet = chosen ? !!step : 'kind' in (plan.items.at(-1) ?? {})
  if (plan.finished) {
    return (
      <div className="plan-tools">
        <PlanTool icon="confirm" label={texts.keepPlan} main onUse={() => play.keepPlan()} />
        <PlanTool icon="forget" label={texts.remove} onUse={() => play.discardPlan()} />
      </div>
    )
  }
  return (
    <div className="plan-tools">
      {planning && editable && step.action !== 'crawl' && step.action !== 'drop' && (
        <PlanTool icon="target" label={texts.retarget} on={plan.retargeting} onUse={() => play.retarget()} />
      )}
      {planning && removable && <PlanTool icon="forget" label={texts.remove} onUse={() => play.forget()} />}
      {planning && canMeet && <PlanTool icon="pause" label={texts.rendezvous} onUse={() => play.addRendezvous()} />}
      {planning && !chosen && plan.items.length > 0 && <PlanTool icon="cancel" label={texts.clearPlan} onUse={() => play.forgetPlan()} />}
      {!planning && <PlanTool icon="plan" label={texts.editPlan} onUse={() => play.togglePlanning()} />}
      {plan.running && <PlanTool icon="cancel" label={texts.stopPlan} onUse={() => play.stopPlan()} />}
      {plan.running && planning && <PlanTool icon="launch" label={texts.resumePlan} main onUse={() => play.togglePlanning()} />}
      {!plan.running && plan.items.length > 0 && <PlanTool icon="launch" label={texts.launch} main onUse={() => play.launch()} />}
    </div>
  )
}
