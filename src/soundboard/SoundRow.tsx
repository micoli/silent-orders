import type { Origin } from '../sound/origins'
import type { Verdict } from './verdicts'

interface Props {
  name: string
  words?: string
  origin: Origin
  verdict?: Verdict
  onPlay: () => void
  onJudge: (verdict: Verdict | undefined) => void
}

export const SoundRow = ({ name, words, origin, verdict, onPlay, onJudge }: Props) => {
  const judge = (given: Verdict) => () => onJudge(verdict === given ? undefined : given)
  return (
    <tr className={verdict}>
      <td>
        <button onClick={onPlay}>▶ {name}</button>
      </td>
      <td>{words}</td>
      <td>
        {origin.source}, {origin.licence}
      </td>
      <td>
        <button aria-pressed={verdict === 'kept'} onClick={judge('kept')}>
          Keep
        </button>
        <button aria-pressed={verdict === 'rejected'} onClick={judge('rejected')}>
          Reject
        </button>
      </td>
    </tr>
  )
}
