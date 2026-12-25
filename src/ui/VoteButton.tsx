import { texts } from '../i18n/texts'

interface Props {
  count: number
  present: number
  voted: boolean
  onVote: () => void
}

export const VoteButton = ({ count, present, voted, onVote }: Props) => (
  <button className={voted ? 'on' : ''} aria-pressed={voted} onClick={onVote}>
    ↩️ {texts.votes(count, present)}
  </button>
)
