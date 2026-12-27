// `[Whispering.]` in a text tells the voice how to read what follows, to the end of the line or the next marker.
const MARKER = /\[[^\]]*\][ \t]*/g

export const withoutIntonation = (text: string): string => text.replace(MARKER, '')
