import { parseInlineMarkdown } from '../releases/inlineMarkdown'

export const InlineMarkdown = ({ text }: { text: string }) =>
  parseInlineMarkdown(text).map(({ kind: Kind, text }, i) => (Kind === 'text' ? text : <Kind key={i}>{text}</Kind>))
