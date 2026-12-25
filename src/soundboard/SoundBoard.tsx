import { useState } from 'react'
import { type Channel, fileOf, SOUNDS } from '../sound/catalog'
import { originOf } from '../sound/origins'
import { CHANNELS } from '../sound/settings'
import { SoundRow } from './SoundRow'
import { keepVerdicts, readVerdicts, type Verdict } from './verdicts'
import { wordsOf } from './words'

const ROWS = [...SOUNDS].flatMap(([name, { channel, variants }]) =>
  Array.from({ length: variants }, (_, i) => ({
    file: fileOf(name, i + 1),
    label: `${name} ${i + 1}`,
    channel,
    words: wordsOf(name, i + 1),
    origin: originOf(name),
  })),
)
const player = new Audio()

// Development only: where each sound is listened to, then kept or rejected.
export const SoundBoard = () => {
  const [channel, setChannel] = useState<Channel>('effects')
  const [verdicts, setVerdicts] = useState(readVerdicts)
  const play = (file: string) => {
    player.src = import.meta.env.BASE_URL + file
    void player.play()
  }
  const judge = (file: string, verdict?: Verdict) => {
    const next = { ...verdicts, [file]: verdict }
    keepVerdicts(next)
    setVerdicts(next)
  }
  const rejected = ROWS.filter(({ file }) => verdicts[file] === 'rejected').map(({ file }) => file)
  return (
    <main>
      <h1>Sounds</h1>
      <nav>
        {CHANNELS.map((each) => (
          <button key={each} aria-pressed={each === channel} onClick={() => setChannel(each)}>
            {each}
          </button>
        ))}
      </nav>
      <p>
        {rejected.length} rejected
        <button disabled={!rejected.length} onClick={() => navigator.clipboard.writeText(rejected.join('\n'))}>
          Copy the list
        </button>
      </p>
      <table>
        <tbody>
          {ROWS.filter((row) => row.channel === channel).map(({ file, label, words, origin }) => (
            <SoundRow
              key={file}
              name={label}
              words={words}
              origin={origin}
              verdict={verdicts[file]}
              onPlay={() => play(file)}
              onJudge={(verdict) => judge(file, verdict)}
            />
          ))}
        </tbody>
      </table>
    </main>
  )
}
