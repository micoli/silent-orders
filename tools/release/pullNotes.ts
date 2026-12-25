import { NOTE_START, noteIn, type ReleaseNote } from '../../src/releases/releaseNote.ts'

export interface Pull {
  number: number
  body: string | null
}

// A pull request counts once however many commits it brought.
export const notesOfPulls = (pulls: readonly Pull[]): { notes: ReleaseNote[]; unreadable: number[] } => {
  const once = [...new Map(pulls.map((pull) => [pull.number, pull])).values()]
  return {
    notes: once.flatMap(({ body }) => noteIn(body) ?? []),
    unreadable: once.filter(({ body }) => body?.includes(NOTE_START) && !noteIn(body)).map(({ number }) => number),
  }
}
