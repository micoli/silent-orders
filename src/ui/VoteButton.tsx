import { texts } from '../i18n/texts'
import { Icon } from './Icon'

interface Props {
  save: string
  count: number
  present: number
  voted: boolean
  onVote: () => void
}

export const VoteButton = ({ save, count, present, voted, onVote }: Props) => (
  <button className={`plain ${voted ? 'on' : ''}`} aria-pressed={voted} onClick={onVote}>
    <Icon name="load" /> {texts.votes(save, count, present)}
  </button>
)
