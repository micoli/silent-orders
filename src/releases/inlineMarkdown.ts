export interface Segment {
  kind: 'text' | 'strong' | 'em' | 'code'
  text: string
}

const TOKEN = /(\*\*[^*]+\*\*|\*(?!\s)[^*]+?(?<!\s)\*|`[^`]+`)/

export const parseInlineMarkdown = (text: string): Segment[] =>
  text
    .split(TOKEN)
    .filter(Boolean)
    .map((part) => {
      if (!TOKEN.test(part)) return { kind: 'text', text: part }
      if (part.startsWith('**')) return { kind: 'strong', text: part.slice(2, -2) }
      return { kind: part.startsWith('*') ? 'em' : 'code', text: part.slice(1, -1) }
    })
