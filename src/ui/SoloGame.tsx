import { useEffect, useMemo, useState } from 'react'
import { keepLastPlayed } from '../game/lastPlayed'
import { LESSONS } from '../game/lesson'
import { LocalDriver } from '../game/localDriver'
import { Play } from '../game/play'
import { gameOf } from '../game/saves'
import { compile } from '../shared/mission/compile'
import { withExtra } from '../shared/mission/extra'
import type { MissionJson, SpecialistKind } from '../shared/mission/schema'
import type { PlanItem } from '../shared/world/plan'
import { LessonScreen } from './LessonScreen'
import { MissionScreen } from './MissionScreen'

interface Props {
  json: MissionJson
  // Who comes along on top of the team of the mission.
  extra?: SpecialistKind | null
  // Whether the lesson is being watched instead.
  shown?: boolean
  onShow?: () => void
  onLessonEnd?: () => void
  // Whether to open with the introduction.
  introduced?: boolean
  onQuit: () => void
}

export const SoloGame = ({ json, extra = null, shown = false, onShow, onLessonEnd, introduced = true, onQuit }: Props) => {
  // A game reached through its lesson opens without the introduction.
  const [lessonFirst] = useState(shown)
  const [{ round, plan }, setAttempt] = useState<{ round: number; plan: PlanItem[] }>({ round: 0, plan: [] })
  const play = useMemo(() => {
    const joined = withExtra(json, extra)
    return new Play(joined, new LocalDriver(compile(joined), gameOf(json.id, extra), plan), introduced && !lessonFirst && round === 0)
  }, [json, extra, round, plan])
  if (import.meta.env.DEV) Object.assign(window, { play })
  useEffect(() => keepLastPlayed(json.id), [json.id])
  const showing = shown && !!LESSONS[json.id]
  useEffect(() => {
    if (showing) play.pause()
  }, [showing, play])
  if (showing) return <LessonScreen json={json} onPlay={() => onLessonEnd?.()} onQuit={onQuit} />
  return (
    <MissionScreen
      key={round}
      play={play}
      onReplay={(keepPlan) => {
        play.abandon()
        setAttempt({ round: round + 1, plan: keepPlan ? play.world.wholePlan : [] })
      }}
      onShow={LESSONS[json.id] && onShow}
      onQuit={onQuit}
    />
  )
}
