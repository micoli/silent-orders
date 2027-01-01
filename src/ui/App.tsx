import { lazy, Suspense, useEffect, useState } from 'react'
import { chosenExtra } from '../game/extraChoice'
import { missionById } from '../shared/mission/missions'
import { type MissionJson, missionSchema } from '../shared/mission/schema'
import { Home } from './Home'
import { close, leaveFor, open, swap, useRoute, welcome } from './navigation'
import { ReplayScreen } from './ReplayScreen'
import { Room } from './Room'
import { SoloGame } from './SoloGame'
import { useNewRelease } from './useNewRelease'
import { useReleaseNotes } from './useReleaseNotes'
import { useRoom } from './useRoom'

const isTrying = import.meta.env.DEV && new URLSearchParams(location.search).has('try')
// Left out of the build, along with the solutions.
const SolutionScreen = import.meta.env.DEV ? lazy(() => import('./SolutionScreen')) : null
const DraftScreen = import.meta.env.DEV ? lazy(() => import('./DraftScreen')) : null
const draftId = new URLSearchParams(location.search).get('draft')
// Read from the query as well as from the end of the address.
const isSolving = () => /[?&]solve\b/.test(location.search + location.hash)

welcome()

export const App = () => {
  const route = useRoute()
  const [draft, setDraft] = useState<MissionJson | null>(null)
  const { room, host, join, leave } = useRoom(route.screen === 'room' ? route.code : null)
  const newRelease = useNewRelease()
  const releaseNotes = useReleaseNotes()

  useEffect(() => {
    if (!isTrying) return
    void fetch('/api/draft')
      .then((response) => response.json())
      .then((data) => setDraft(missionSchema.parse(data)))
  }, [])

  if (draft) return <SoloGame json={draft} introduced={false} onQuit={() => setDraft(null)} />
  if (DraftScreen && draftId) {
    return (
      <Suspense>
        <DraftScreen id={draftId} />
      </Suspense>
    )
  }
  if (route.screen === 'room') {
    const { code, era } = route
    const onEra = (next: MissionJson['era']) => swap({ screen: 'room', code, era: next })
    return room && <Room code={room.code} session={room.session} era={era} onEra={onEra} onLeave={leave} />
  }
  if (route.screen === 'replay') {
    return (
      <ReplayScreen
        key={route.data}
        data={route.data}
        onPlay={(mission) => open({ screen: 'play', mission })}
        onQuit={() => close({ screen: 'title' })}
      />
    )
  }
  if (route.screen === 'play' || route.screen === 'lesson') {
    const { mission } = route
    const json = missionById(mission)!
    if (SolutionScreen && route.screen === 'play' && isSolving()) {
      return (
        <Suspense>
          <SolutionScreen key={mission} json={json} onQuit={() => close({ screen: 'title' })} />
        </Suspense>
      )
    }
    return (
      <SoloGame
        key={mission}
        json={json}
        extra={chosenExtra(json)}
        shown={route.screen === 'lesson'}
        onShow={() => open({ screen: 'lesson', mission })}
        onLessonEnd={() => leaveFor({ screen: 'play', mission })}
        onQuit={() => close({ screen: 'title' })}
      />
    )
  }
  return <Home route={route} onHost={host} onJoin={join} newRelease={newRelease} releaseNotes={releaseNotes} />
}
