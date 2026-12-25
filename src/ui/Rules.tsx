import { texts } from '../i18n/texts'

export const Rules = ({ open = false }: { open?: boolean }) => (
  <details className="rules" open={open}>
    <summary>{texts.reminders}</summary>
    <ul>
      {texts.help.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  </details>
)
