import { useState } from 'react'
import { language, texts } from '../i18n/texts'
import type { PublishedNote } from '../releases/publishedNotes'
import { operationOf } from '../releases/release'
import { InlineMarkdown } from './InlineMarkdown'
import { Panel } from './Panel'

interface Props {
  // Newest first, null while they load.
  notes: PublishedNote[] | null
  onClose: () => void
}

const dateOf = (iso: string) => new Date(iso).toLocaleDateString(language, { day: 'numeric', month: 'long', year: 'numeric' })

export const ReleaseNotesPanel = ({ notes, onClose }: Props) => {
  const [at, setAt] = useState(0)
  const note = notes?.[at]
  if (!note) {
    return (
      <Panel title={texts.news} button={texts.close} onButton={onClose}>
        <p className="hint">{notes ? texts.noNews : texts.loadingNews}</p>
      </Panel>
    )
  }
  return (
    <Panel
      title={texts.news}
      reference={`${texts.operation(operationOf(note.tag))}, ${dateOf(note.publishedAt)}`}
      button={texts.close}
      onButton={onClose}
    >
      <h3>
        <InlineMarkdown text={note.title[language]} />
      </h3>
      <ul className="news">
        {note.items[language].map((item) => (
          <li key={item}>
            <InlineMarkdown text={item} />
          </li>
        ))}
      </ul>
      {notes.length > 1 && (
        <nav className="orders history">
          <button disabled={at === notes.length - 1} onClick={() => setAt(at + 1)}>
            {texts.olderNews}
          </button>
          <span>
            {notes.length - at}/{notes.length}
          </span>
          <button disabled={at === 0} onClick={() => setAt(at - 1)}>
            {texts.newerNews}
          </button>
        </nav>
      )}
    </Panel>
  )
}
