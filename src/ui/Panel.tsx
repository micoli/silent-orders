interface Props {
  title: string
  text?: string
  lines: string[]
  button: string
  // Absent when there is nothing to do but wait.
  onButton?: () => void
  others?: { label: string; onUse: () => void }[]
}

export const Panel = ({ title, text, lines, button, onButton, others = [] }: Props) => (
  <div className="panel">
    <div role="dialog" aria-label={title}>
      <h1>{title}</h1>
      {text && <p className="text">{text}</p>}
      <ul>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <button disabled={!onButton} onClick={onButton}>
        {button}
      </button>
      {others.map(({ label, onUse }) => (
        <button key={label} className="plain" onClick={onUse}>
          {label}
        </button>
      ))}
    </div>
  </div>
)
